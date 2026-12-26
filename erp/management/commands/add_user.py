from getpass import getpass
from django.core.management.base import BaseCommand
from django.contrib.auth.models import Group,User
from django.contrib.auth.password_validation import validate_password
class Command(BaseCommand):
    def add_arguments(self,p): p.add_argument('username'); p.add_argument('role',choices=['Admin','Manager','HR','Sales','Store'])
    def handle(self,*a,**o):
        pw=getpass(); validate_password(pw)
        u=User.objects.create_user(o['username'],password=pw); u.groups.add(Group.objects.get(name=o['role']))
