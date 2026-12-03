from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework import status
from rest_framework.test import APIClient

from apps.bucketlists.models import Achievement, BucketList, BucketListItem, Category, UserAchievement
from apps.memories.models import Memory
from apps.planner.models import TravelPlan
from apps.social.models import SharedList

User = get_user_model()


class LittleBucketListAPITests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.category = Category.objects.create(
            name='Travel & Adventure',
            slug='travel-adventure',
            is_default=True,
            is_visible=True,
        )
        self.ach_first = Achievement.objects.create(
            code='first_dream_added',
            title='First Dream Added',
            description='Added your first dream.',
            threshold=1,
        )
        self.ach_completed = Achievement.objects.create(
            code='first_dream_completed',
            title='First Dream Completed',
            description='Completed your first dream.',
            threshold=1,
        )
        self.user_a = User.objects.create_user(email='alice@example.com', username='alice', password='Password123!')
        self.user_b = User.objects.create_user(email='bob@example.com', username='bob', password='Password123!')
        self.admin_user = User.objects.create_superuser(email='admin@example.com', username='adminuser', password='Password123!')

    def test_register_and_login(self):
        res = self.client.post('/api/auth/register/', {
            'email': 'clara@example.com',
            'username': 'clara',
            'password': 'StrongPassword123!',
            'display_name': 'Clara',
        }, format='json')
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertIn('tokens', res.data)

        login_res = self.client.post('/api/auth/login/', {
            'email': 'clara@example.com',
            'password': 'StrongPassword123!',
        }, format='json')
        self.assertEqual(login_res.status_code, status.HTTP_200_OK)
        self.assertIn('access', login_res.data['tokens'])

    def test_bucket_list_crud_and_ownership(self):
        self.client.force_authenticate(user=self.user_a)
        bl = BucketList.objects.create(user=self.user_a, title='Alice Dreams', is_default=True)

        create_res = self.client.post('/api/bucketlists/items/', {
            'bucket_list': bl.id,
            'category': self.category.id,
            'title': 'See Northern Lights',
            'priority': 'dream',
            'location': 'Norway',
            'tags_list': ['winter', 'aurora'],
        }, format='json')
        self.assertEqual(create_res.status_code, status.HTTP_201_CREATED)
        item_id = create_res.data['id']

        # Achievement 'first_dream_added' unlocked, 'first_dream_completed' NOT unlocked
        self.assertTrue(UserAchievement.objects.filter(user=self.user_a, achievement=self.ach_first).exists())
        self.assertFalse(UserAchievement.objects.filter(user=self.user_a, achievement=self.ach_completed).exists())

        # User B cannot access or edit User A's item
        self.client.force_authenticate(user=self.user_b)
        get_res = self.client.get(f'/api/bucketlists/items/{item_id}/')
        self.assertEqual(get_res.status_code, status.HTTP_404_NOT_FOUND)

        patch_res = self.client.patch(f'/api/bucketlists/items/{item_id}/', {'title': 'Hacked'}, format='json')
        self.assertEqual(patch_res.status_code, status.HTTP_404_NOT_FOUND)

        # User A marks completed -> unlocks first_dream_completed
        self.client.force_authenticate(user=self.user_a)
        done_res = self.client.patch(f'/api/bucketlists/items/{item_id}/', {'status': 'completed'}, format='json')
        self.assertEqual(done_res.status_code, status.HTTP_200_OK)
        self.assertTrue(UserAchievement.objects.filter(user=self.user_a, achievement=self.ach_completed).exists())

    def test_category_permissions(self):
        self.client.force_authenticate(user=self.user_a)
        # Cannot delete default category
        del_res = self.client.delete(f'/api/bucketlists/categories/{self.category.id}/')
        self.assertEqual(del_res.status_code, status.HTTP_403_FORBIDDEN)

        # Can create custom category
        create_res = self.client.post('/api/bucketlists/categories/', {
            'name': 'Cozy Reading',
            'colour': '#E9E2F7',
        }, format='json')
        self.assertEqual(create_res.status_code, status.HTTP_201_CREATED)

    def test_travel_plan_and_memory_ownership(self):
        self.client.force_authenticate(user=self.user_a)
        tp_res = self.client.post('/api/planner/travel-plans/', {
            'title': 'Paris Spring',
            'destination_name': 'Paris',
            'country': 'France',
            'city': 'Paris',
        }, format='json')
        self.assertEqual(tp_res.status_code, status.HTTP_201_CREATED)
        tp_id = tp_res.data['id']

        mem_res = self.client.post('/api/memories/', {
            'title': 'Croissants by the Seine',
            'location': 'Paris',
        }, format='json')
        self.assertEqual(mem_res.status_code, status.HTTP_201_CREATED)

        self.client.force_authenticate(user=self.user_b)
        self.assertEqual(self.client.get(f'/api/planner/travel-plans/{tp_id}/').status_code, status.HTTP_404_NOT_FOUND)
        self.assertEqual(self.client.get(f'/api/memories/{mem_res.data["id"]}/').status_code, status.HTTP_404_NOT_FOUND)

    def test_sharing_permissions(self):
        bl = BucketList.objects.create(user=self.user_a, title='Shared List')
        BucketListItem.objects.create(
            bucket_list=bl,
            user=self.user_a,
            title='Visit Kyoto',
            personal_notes='Secret note',
            estimated_budget=2500,
        )
        share = SharedList.objects.create(user=self.user_a, bucket_list=bl, visibility=SharedList.Visibility.PRIVATE)

        # Private share denied publicly
        res_priv = self.client.get(f'/api/social/public/list/{share.share_token}/')
        self.assertEqual(res_priv.status_code, status.HTTP_403_FORBIDDEN)

        # Unlisted share allowed without leaking notes/budget
        share.visibility = SharedList.Visibility.UNLISTED
        share.save()
        res_pub = self.client.get(f'/api/social/public/list/{share.share_token}/')
        self.assertEqual(res_pub.status_code, status.HTTP_200_OK)
        self.assertNotIn('personal_notes', res_pub.data['items'][0])
        self.assertNotIn('estimated_budget', res_pub.data['items'][0])

    def test_admin_access_restrictions(self):
        self.client.force_authenticate(user=self.user_a)
        res_user = self.client.get('/api/core/admin/overview/')
        self.assertEqual(res_user.status_code, status.HTTP_403_FORBIDDEN)

        self.client.force_authenticate(user=self.admin_user)
        res_admin = self.client.get('/api/core/admin/overview/')
        self.assertEqual(res_admin.status_code, status.HTTP_200_OK)
        self.assertIn('total_users', res_admin.data)

    def test_search_and_filtering(self):
        self.client.force_authenticate(user=self.user_a)
        bl = BucketList.objects.create(user=self.user_a, title='Main')
        BucketListItem.objects.create(bucket_list=bl, user=self.user_a, title='Climb Fuji', status='pending')
        BucketListItem.objects.create(bucket_list=bl, user=self.user_a, title='Read 20 books', status='completed')

        res = self.client.get('/api/bucketlists/items/?status=completed')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res.data['results']), 1)
        self.assertEqual(res.data['results'][0]['title'], 'Read 20 books')

        search_res = self.client.get('/api/core/search/?q=Fuji')
        self.assertEqual(search_res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(search_res.data['items']), 1)
