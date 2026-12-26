import os
from django.core.management.base import BaseCommand
from django.contrib.auth.models import Group,User
class Command(BaseCommand):
    def handle(self,*a,**k):
        for n in ['Admin','Manager','HR','Sales','Store']: Group.objects.get_or_create(name=n)
        pw=os.environ.get('ADMIN_PASSWORD')
        if pw and not User.objects.filter(username='admin').exists(): User.objects.create_superuser('admin',password=pw)
