from django.urls import path,include
from rest_framework.routers import SimpleRouter
from erp import api
r=SimpleRouter()
for name in api.TABLES: r.register(name,api.viewset(name),basename=name)
urlpatterns=[path('api/data/',api.data),path('api/login/',api.sign_in),path('api/logout/',api.sign_out),path('api/',include(r.urls))]
