import json
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
from pathlib import Path
from urllib.request import Request, urlopen

from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from PIL import Image

from catalog.models import Category, Product

DATA_FILE = Path(__file__).resolve().parents[2] / 'data' / 'products.json'


def download(product):
    """Download one picture and return it as a small JPEG. Returns None if it fails."""
    try:
        request = Request(product.image_source, headers={'User-Agent': 'Mozilla/5.0'})
        with urlopen(request, timeout=20) as response:
            picture = Image.open(BytesIO(response.read())).convert('RGB')
        picture.thumbnail((900, 1200))
        output = BytesIO()
        picture.save(output, 'JPEG', quality=82)
        return output.getvalue()
    except Exception:
        return None


class Command(BaseCommand):
    help = 'Add the Andaaz products to SQLite and save their pictures. Safe to run again.'

    def handle(self, *args, **options):
        rows = json.loads(DATA_FILE.read_text(encoding='utf-8'))
        for row in rows:
            category_name = row.pop('category')
            category, created = Category.objects.get_or_create(name=category_name)
            Product.objects.get_or_create(
                name=row.pop('name'), color=row.pop('color'), defaults={**row, 'category': category},
            )
        self.stdout.write(f'{Product.objects.count()} products are in the database.')

        # Save pictures on this computer, so the store works without internet.
        waiting = list(Product.objects.filter(image='').exclude(image_source=''))
        self.stdout.write(f'Downloading {len(waiting)} pictures. Please wait...')
        saved = 0
        with ThreadPoolExecutor(max_workers=8) as workers:
            for product, picture in zip(waiting, workers.map(download, waiting)):
                if picture is not None:
                    product.image.save(f'product-{product.id}.jpg', ContentFile(picture))
                    saved += 1
        self.stdout.write(self.style.SUCCESS(f'{saved} pictures saved.'))
        if saved < len(waiting):
            self.stdout.write('Some pictures failed. Check your internet and run this command again.')
