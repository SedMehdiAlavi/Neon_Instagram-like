from django.views.generic import TemplateView


class FrontendPageView(TemplateView):
    page_name = ""

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context["page_name"] = self.page_name
        return context


class LoginPageView(TemplateView):
    template_name = "frontend/login.html"


class ProfileSetupPageView(FrontendPageView):
    template_name = "frontend/profile_setup.html"
    page_name = "profile_setup"


class HomePageView(FrontendPageView):
    template_name = "frontend/home.html"
    page_name = "home"


class ProfilePageView(FrontendPageView):
    template_name = "frontend/profile.html"
    page_name = "profile"


class PublicProfilePageView(FrontendPageView):
    template_name = "frontend/public_profile.html"
    page_name = "profile"

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context["user_id"] = self.kwargs["user_id"]
        return context


class ExplorePageView(FrontendPageView):
    template_name = "frontend/explore.html"
    page_name = "explore"


class CreatePostPageView(FrontendPageView):
    template_name = "frontend/create_post.html"
    page_name = "create"
    
    
class CreateStoryPageView(FrontendPageView):
    template_name = "frontend/create_story.html"
    page_name = "create_story"


class MessagesPageView(FrontendPageView):
    template_name = "frontend/messages.html"
    page_name = "messages"