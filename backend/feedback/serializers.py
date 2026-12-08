from rest_framework import serializers


class FeedbackItemSerializer(serializers.Serializer):
    """Messages are safe for students: the rules name hidden tests only by their
    number and verdict (feedback/rules.py), and the AI never receives hidden test
    data in the first place (feedback/ai.py)."""

    kind = serializers.CharField()
    message = serializers.CharField()
    error_category = serializers.CharField(allow_null=True)
    line_start = serializers.IntegerField(allow_null=True)
    line_end = serializers.IntegerField(allow_null=True)
    criterion_title = serializers.CharField(source='criterion.title', default=None)


class FeedbackSerializer(serializers.Serializer):
    source = serializers.CharField()
    summary = serializers.CharField()
    created_at = serializers.DateTimeField()
    items = FeedbackItemSerializer(many=True)
