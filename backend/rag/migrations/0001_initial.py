# Generated manually to match backend/rag/models.py (Django 4.0.1)

from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    initial = True

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name='UserRAGSettings',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('encrypted_groq_api_key', models.TextField(blank=True, default='')),
                ('groq_key_hint', models.CharField(blank=True, default='', max_length=32)),
                ('groq_model', models.CharField(default='llama-3.1-8b-instant', max_length=100)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('user', models.OneToOneField(on_delete=django.db.models.deletion.CASCADE, related_name='rag_settings', to=settings.AUTH_USER_MODEL)),
            ],
            options={
                'verbose_name': 'User RAG Settings',
                'verbose_name_plural': 'User RAG Settings',
            },
        ),
    ]
