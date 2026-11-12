from rest_framework import serializers


class AssistantChatSerializer(serializers.Serializer):
    query = serializers.CharField(max_length=800, trim_whitespace=True)
    company_slug = serializers.ChoiceField(
        choices=("reliance-industries", "adani-enterprises", "hdfc-bank"), required=False, allow_blank=True
    )

    def validate_query(self, value):
        if not value.strip():
            raise serializers.ValidationError("Enter a question first.")
        return value.strip()


