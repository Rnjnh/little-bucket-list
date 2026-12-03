import os
from io import BytesIO
from PIL import Image
from django.conf import settings
from rest_framework.exceptions import ValidationError


def validate_image_file(file_obj):
    """Validate uploaded image size, extension, and actual image integrity."""
    if not file_obj:
        return

    if file_obj.size > settings.MAX_UPLOAD_SIZE_BYTES:
        raise ValidationError('Image file size must be 5 MB or less.')

    _, ext = os.path.splitext(file_obj.name.lower())
    if ext not in settings.ALLOWED_IMAGE_EXTENSIONS:
        raise ValidationError('Unsupported image format. Allowed: JPG, JPEG, PNG, WEBP, GIF.')

    try:
        file_obj.seek(0)
        img = Image.open(BytesIO(file_obj.read()))
        img.verify()
        file_obj.seek(0)
    except Exception:
        raise ValidationError('Uploaded file is not a valid image.')
