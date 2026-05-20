from django.views.generic import TemplateView


class FrontendPageView(TemplateView):
    page_name = ""

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context["page_name"] = self.page_name
        return context


class LoginPageView(TemplateView):
    template_name = "frontend/login.html"


class HomePageView(FrontendPageView):
    template_name = "frontend/home.html"
    page_name = "home"


class ProfilePageView(FrontendPageView):
    template_name = "frontend/profile.html"
    page_name = "profile"


class ExplorePageView(FrontendPageView):
    template_name = "frontend/explore.html"
    page_name = "explore"


class MessagesPageView(FrontendPageView):
    template_name = "frontend/messages.html"
    page_name = "messages"