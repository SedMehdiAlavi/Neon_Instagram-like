from django.views.generic import TemplateView


class LoginPageView(TemplateView):
    template_name = "frontend/login.html"


class HomePageView(TemplateView):
    template_name = "frontend/home.html"
    
    
class ProfilePageView(TemplateView):
    template_name = "frontend/profile.html"
    
    
class ExplorePageView(TemplateView):
    template_name = "frontend/explore.html"