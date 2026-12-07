"""Deployment endpoints: the health check and the frontend's index page."""

from django.conf import settings
from django.http import FileResponse, Http404, JsonResponse
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_safe


@require_safe
@never_cache
def health(request):
    """Liveness check for the hosting platform. Needs no sign-in and touches no data.

    It deliberately says nothing about the database, Redis or versions, so it
    exposes no infrastructure details (AGENTS.md).
    """
    return JsonResponse({'status': 'ok'})


@require_safe
@never_cache
def spa_index(request):
    """The built frontend's index.html, for page routes such as /my-courses.

    React Router picks the page in the browser. never_cache makes browsers ask
    again after each deploy, so they never load old, removed asset files.
    """
    index = settings.FRONTEND_DIST_DIR / 'index.html'
    if not index.is_file():
        # In development the Vite dev server serves the pages instead.
        raise Http404('The frontend has not been built.')
    return FileResponse(index.open('rb'), content_type='text/html; charset=utf-8')
