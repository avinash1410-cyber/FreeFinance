from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('trader', '0001_initial'),
    ]

    operations = [
        migrations.AddField(
            model_name='trader',
            name='is_verified',
            field=models.BooleanField(default=False, help_text='Verified via Upstox Demat Account'),
        ),
        migrations.AddField(
            model_name='trader',
            name='upstox_ucc',
            field=models.CharField(blank=True, help_text='Linked Upstox UCC Code', max_length=100, null=True),
        ),
    ]
