from django.core.management.base import BaseCommand

from assistant.ingestion.build_index import main


class Command(BaseCommand):
    help = "Build the local search index from approved PDF pages."

    def handle(self, *args, **options):
        main()
