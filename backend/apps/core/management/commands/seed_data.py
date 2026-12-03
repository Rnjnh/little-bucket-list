from datetime import date, timedelta
from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.utils import timezone

from apps.accounts.models import UserPreference, UserProfile
from apps.bucketlists.achievements import evaluate_user_achievements
from apps.bucketlists.models import Achievement, BucketList, BucketListItem, Category
from apps.core.models import FAQItem, SiteAnnouncement, Testimonial
from apps.inspiration.models import InspirationCollection, InspirationIdea
from apps.memories.models import Memory, MemoryPhoto
from apps.planner.models import CalendarEvent, TravelActivity, TravelPackingItem, TravelPlan

User = get_user_model()


class Command(BaseCommand):
    help = 'Seed initial categories, achievements, inspiration, FAQs, testimonials, and demo/admin accounts.'

    def handle(self, *args, **options):
        self.stdout.write('Seeding Little Bucket List data...')

        categories_data = [
            ('Travel & Adventure', 'travel-adventure', 'Plane', '#F6DCE5', 'Explore new horizons, hidden gems, and unforgettable journeys.', 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&q=80'),
            ('Food & Experiences', 'food-experiences', 'Utensils', '#F8DDCB', 'Savor world cuisines, cozy cafes, and memorable dining.', 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=800&q=80'),
            ('Personal Growth', 'personal-growth', 'Sprout', '#DCE9DC', 'Mindfulness, confidence, and becoming your best self.', 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?w=800&q=80'),
            ('Education & Career', 'education-career', 'BookOpen', '#E9E2F7', 'Milestones, bold projects, and lifelong learning.', 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=800&q=80'),
            ('Health & Fitness', 'health-fitness', 'HeartPulse', '#DCE9DC', 'Run races, feel strong, and nourish body and mind.', 'https://images.unsplash.com/photo-1518611012118-696072aa579a?w=800&q=80'),
            ('Relationships', 'relationships', 'Heart', '#F6DCE5', 'Deep connections, romantic dates, and heartfelt moments.', 'https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?w=800&q=80'),
            ('Family & Friends', 'family-friends', 'Users', '#F8DDCB', 'Traditions, reunions, and laughter with your favorite people.', 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=800&q=80'),
            ('Finance & Lifestyle', 'finance-lifestyle', 'Sparkles', '#E9E2F7', 'Dream home corners, financial peace, and intentional living.', 'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=800&q=80'),
            ('Creative Hobbies', 'creative-hobbies', 'Palette', '#F6DCE5', 'Pottery, painting, photography, and making things by hand.', 'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=800&q=80'),
            ('Things to Learn', 'things-to-learn', 'GraduationCap', '#E9E2F7', 'Languages, instruments, recipes, and curious skills.', 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800&q=80'),
            ('Childhood Dreams', 'childhood-dreams', 'Star', '#F8DDCB', 'Whimsical wishes your younger self always wanted to do.', 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800&q=80'),
            ('Random Little Things', 'random-little-things', 'Coffee', '#DCE9DC', 'Simple everyday joys that make life feel magical.', 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=800&q=80'),
        ]

        cat_map = {}
        for name, slug, icon, colour, desc, img in categories_data:
            cat, _ = Category.objects.get_or_create(
                owner=None,
                slug=slug,
                defaults={
                    'name': name,
                    'icon': icon,
                    'colour': colour,
                    'description': desc,
                    'cover_image_url': img,
                    'is_default': True,
                    'is_visible': True,
                },
            )
            cat_map[slug] = cat

        achievements_data = [
            ('first_dream_added', 'First Dream Added', 'Added your very first dream to your Little Bucket List.', 'Sparkles', '#F6DCE5', 1),
            ('first_dream_completed', 'First Dream Completed', 'Turned your first dream into a real memory.', 'CheckCircle2', '#DCE9DC', 1),
            ('dream_collector_10', 'Dream Collector', 'Collected 10 inspiring dreams on your bucket list.', 'BookmarkHeart', '#E9E2F7', 10),
            ('little_adventurer_5', 'Little Adventurer', 'Completed 5 Travel & Adventure dreams.', 'Compass', '#F8DDCB', 5),
            ('memory_keeper_10', 'Memory Keeper', 'Preserved 10 cherished memories in your journal.', 'Camera', '#F6DCE5', 10),
            ('goal_getter_10', 'Goal Getter', 'Completed 10 bucket list dreams.', 'Trophy', '#DCE9DC', 10),
            ('dream_big_50', 'Dream Big', 'Curated 50 dreams across your bucket lists.', 'Crown', '#E9E2F7', 50),
        ]
        for code, title, desc, icon, colour, threshold in achievements_data:
            Achievement.objects.get_or_create(
                code=code,
                defaults={
                    'title': title,
                    'description': desc,
                    'icon': icon,
                    'colour': colour,
                    'threshold': threshold,
                },
            )

        collections_data = [
            ('50 Things to Do Before 25', '50-things-before-25', 'Iconic adventures, bold leaps, and sweet milestones for your twenties.', True, False, '', 'https://images.unsplash.com/photo-1527631746610-bca00a040d60?w=800&q=80'),
            ('A Summer Bucket List', 'summer-bucket-list', 'Sun-soaked road trips, beach picnics, and golden hour memories.', True, True, 'Summer', 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&q=80'),
            ('Little Things That Make Life Beautiful', 'little-things-beautiful', 'Slow mornings, handwritten letters, and cozy everyday rituals.', True, True, 'Spring', 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=800&q=80'),
            ('Solo Travel Dreams', 'solo-travel-dreams', 'Empowering journeys to discover the world at your own pace.', True, False, '', 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=800&q=80'),
            ('Things to Do With Your Best Friends', 'things-with-best-friends', 'Road trips, themed dinner nights, and unforgettable group traditions.', True, False, '', 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=800&q=80'),
            ('100 Adventures to Try', '100-adventures-to-try', 'From stargazing in the desert to learning to surf at dawn.', True, True, 'Autumn', 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800&q=80'),
        ]
        col_map = {}
        for title, slug, desc, featured, seasonal, season_tag, img in collections_data:
            col, _ = InspirationCollection.objects.get_or_create(
                slug=slug,
                defaults={
                    'title': title,
                    'description': desc,
                    'is_featured': featured,
                    'is_seasonal': seasonal,
                    'season_tag': season_tag,
                    'cover_image_url': img,
                },
            )
            col_map[slug] = col

        ideas_data = [
            ('Watch the Northern Lights', 'Stand beneath dancing emerald auroras on a crisp winter night.', 'travel-adventure', '100-adventures-to-try', 'Tromso, Norway', 1800, True, True, True, 'https://images.unsplash.com/photo-1531366936337-7c912a4589a7?w=800&q=80'),
            ('Visit Paris', 'Stroll along the Seine at dusk, sip espresso at a corner cafe, and see the Eiffel Tower sparkle.', 'travel-adventure', 'solo-travel-dreams', 'Paris, France', 2200, True, True, True, 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=800&q=80'),
            ('Learn pottery', 'Spin clay on a wheel and glaze your own handmade morning mug.', 'creative-hobbies', 'little-things-beautiful', 'Local Studio', 180, True, True, False, 'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=800&q=80'),
            ('Watch a sunrise at the beach', 'Bring a warm blanket and thermos of tea to greet the first golden light over the waves.', 'random-little-things', 'summer-bucket-list', 'Coastal Beach', 20, True, False, True, 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&q=80'),
            ('Start a little business', 'Launch a passion project or creative shop that shares something you love with the world.', 'education-career', '50-things-before-25', 'Home Studio', 500, True, True, False, 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=800&q=80'),
            ('Go on a solo trip', 'Book a weekend getaway for one, follow your curiosity, and journal in cozy cafes.', 'travel-adventure', 'solo-travel-dreams', 'Kyoto, Japan', 1400, True, True, True, 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=800&q=80'),
            ('Host a candlelit picnic with friends', 'Pack artisanal cheese, fairy lights, and Polaroid film for golden hour.', 'family-friends', 'things-with-best-friends', 'Botanical Park', 80, False, True, True, 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=800&q=80'),
            ('Bake sourdough from scratch', 'Nurture your own starter and pull a crusty golden loaf from the oven.', 'food-experiences', 'little-things-beautiful', 'Home Kitchen', 25, False, True, False, 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=800&q=80'),
            ('Take a hot air balloon ride', 'Float silently above valleys at sunrise.', 'childhood-dreams', '100-adventures-to-try', 'Cappadocia, Turkey', 350, False, True, True, 'https://images.unsplash.com/photo-1507608616759-54f48f0af0ee?w=800&q=80'),
            ('Write a letter to your future self', 'Seal your hopes and reflections to open five years from today.', 'personal-growth', '50-things-before-25', 'Home Desk', 0, False, False, True, 'https://images.unsplash.com/photo-1455390582262-044cdead277a?w=800&q=80'),
        ]
        for title, desc, cat_slug, col_slug, loc, budget, feat, trend, pick, img in ideas_data:
            InspirationIdea.objects.get_or_create(
                title=title,
                defaults={
                    'description': desc,
                    'category': cat_map.get(cat_slug),
                    'collection': col_map.get(col_slug),
                    'location': loc,
                    'estimated_budget': budget,
                    'is_featured': feat,
                    'is_trending': trend,
                    'is_editors_pick': pick,
                    'cover_image_url': img,
                },
            )

        faqs_data = [
            ('Is Little Bucket List free to use?', 'Yes! You can create unlimited bucket lists, track dreams, plan trips, and save memories in your personal digital space.', 1),
            ('Are my bucket lists and memories private?', 'By default, everything you create is 100% private to your account. You can optionally share specific lists using unlisted or public links.', 2),
            ('Can I export or print my bucket list?', 'Yes! You can export your bucket list as a beautifully formatted printable PDF, download a CSV, or export a full JSON backup anytime.', 3),
            ('How do achievements work?', 'Achievements unlock automatically when you reach real milestones, like adding your first dream, completing 5 travel adventures, or saving 10 memories.', 4),
        ]
        for q, a, order in faqs_data:
            FAQItem.objects.get_or_create(question=q, defaults={'answer': a, 'sort_order': order})

        testimonials_data = [
            ('Clara Bennett', 'Illustrator & Solo Traveler', 'Little Bucket List feels like my favorite linen-bound planner come to life. I finally booked my solo trip to Kyoto!', 5),
            ('Maya Lin', 'Product Designer', 'Saving Polaroid-style memories right next to completed dreams makes every little milestone feel worth celebrating.', 5),
            ('Sophie Laurent', 'Pastry Chef', 'The travel planner and packing checklists turned our chaotic summer road trip into the smoothest adventure ever.', 5),
        ]
        for name, role, quote, rating in testimonials_data:
            Testimonial.objects.get_or_create(
                author_name=name,
                defaults={'author_role': role, 'quote': quote, 'rating': rating},
            )

        SiteAnnouncement.objects.get_or_create(
            title='Welcome to Little Bucket List',
            defaults={'message': 'Dream a little. Do a little. Remember it forever.'},
        )

        # Create Admin Account
        admin_user, created = User.objects.get_or_create(
            email='admin@littlebucketlist.app',
            defaults={
                'username': 'admin',
                'role': User.Role.ADMIN,
                'is_staff': True,
                'is_superuser': True,
                'is_email_verified': True,
            },
        )
        if created:
            admin_user.set_password('Admin123!')
            admin_user.save()
            UserProfile.objects.get_or_create(user=admin_user, defaults={'display_name': 'Little Bucket Admin'})
            UserPreference.objects.get_or_create(user=admin_user, defaults={'onboarding_completed': True})

        # Create Demo User Account
        demo_user, d_created = User.objects.get_or_create(
            email='dreamer@littlebucketlist.app',
            defaults={
                'username': 'clara',
                'role': User.Role.USER,
                'is_email_verified': True,
            },
        )
        if d_created:
            demo_user.set_password('Dreamer123!')
            demo_user.save()
            UserProfile.objects.get_or_create(
                user=demo_user,
                defaults={
                    'display_name': 'Clara',
                    'bio': 'Collecting sunlit mornings, pottery mugs, and passport stamps.',
                    'location': 'San Francisco, CA',
                    'interests': ['Travel', 'Pottery', 'Film Photography', 'Cozy Cafes'],
                    'is_public_profile': True,
                },
            )
            UserPreference.objects.get_or_create(user=demo_user, defaults={'onboarding_completed': True})

            bl = BucketList.objects.create(
                user=demo_user,
                title='My Little Bucket List',
                description='Dreams big and small for a joyful life.',
                is_default=True,
            )
            sample_items = [
                ('Watch the Northern Lights', 'travel-adventure', 'pending', 'dream', date.today() + timedelta(days=90), 'Tromso, Norway', 1800, 'https://images.unsplash.com/photo-1531366936337-7c912a4589a7?w=800&q=80'),
                ('Learn wheel-thrown pottery', 'creative-hobbies', 'in_progress', 'high', date.today() + timedelta(days=20), 'Clay Studio', 180, 'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=800&q=80'),
                ('Watch a sunrise at the beach', 'random-little-things', 'completed', 'medium', date.today() - timedelta(days=14), 'Half Moon Bay', 20, 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&q=80'),
                ('Bake artisanal sourdough', 'food-experiences', 'completed', 'low', date.today() - timedelta(days=30), 'Home Kitchen', 25, 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=800&q=80'),
            ]
            created_items = []
            for idx, (title, c_slug, st, prio, t_date, loc, budget, img) in enumerate(sample_items):
                item = BucketListItem.objects.create(
                    bucket_list=bl,
                    user=demo_user,
                    category=cat_map.get(c_slug),
                    title=title,
                    status=st,
                    priority=prio,
                    target_date=t_date,
                    location=loc,
                    estimated_budget=budget,
                    cover_image_url=img,
                    is_favourite=(idx < 2),
                    sort_order=idx,
                )
                created_items.append(item)

            # Demo Travel Plan
            tp = TravelPlan.objects.create(
                user=demo_user,
                bucket_list_item=created_items[0],
                title='Arctic Aurora Escape',
                destination_name='Tromso & Lofoten',
                country='Norway',
                city='Tromso',
                start_date=date.today() + timedelta(days=88),
                end_date=date.today() + timedelta(days=94),
                companions='Solo + Photography Group',
                estimated_budget=1800,
                accommodation_details='Cozy wooden cabin overlooking the fjord',
                travel_notes='Pack thermal layers and tripod for aurora shots.',
                cover_image_url='https://images.unsplash.com/photo-1531366936337-7c912a4589a7?w=800&q=80',
                latitude=69.6492,
                longitude=18.9553,
            )
            TravelActivity.objects.create(travel_plan=tp, title='Northern Lights Fjord Tour', day_number=1, scheduled_time='20:00', location='Tromso Harbor')
            TravelPackingItem.objects.create(travel_plan=tp, item_name='Thermal wool base layers', category='Clothing', quantity=3, is_packed=True)
            TravelPackingItem.objects.create(travel_plan=tp, item_name='Camera + Tripod', category='Tech', quantity=1, is_packed=False)

            # Demo Calendar Event
            CalendarEvent.objects.create(
                user=demo_user,
                bucket_list_item=created_items[1],
                category=cat_map.get('creative-hobbies'),
                title='Pottery Wheel Intro Class',
                description='First 2-hour session making a ceramic mug.',
                start_datetime=timezone.now() + timedelta(days=3),
                location='Clay Studio',
                colour='#F6DCE5',
            )

            # Demo Memory
            mem = Memory.objects.create(
                user=demo_user,
                bucket_list_item=created_items[2],
                title='Golden Dawn at Half Moon Bay',
                caption='Warm tea, pink skies, and quiet waves.',
                description='Woke up at 5:15 AM and drove out to the coast with a thermos of chamomile tea.',
                reflection='Reminded me how restorative early mornings can be.',
                memory_date=date.today() - timedelta(days=14),
                location='Half Moon Bay, CA',
                mood='Peaceful',
                is_favourite=True,
                is_public=True,
            )
            MemoryPhoto.objects.create(
                memory=mem,
                image_url='https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&q=80',
                caption='First light over the water',
            )
            evaluate_user_achievements(demo_user)

        self.stdout.write(self.style.SUCCESS('Seed data applied successfully!'))
