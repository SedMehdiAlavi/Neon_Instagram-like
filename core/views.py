from django.views.generic import TemplateView


class LoginPageView(TemplateView):
    template_name = "frontend/login.html"


class HomePageView(TemplateView):
    template_name = "frontend/home.html"