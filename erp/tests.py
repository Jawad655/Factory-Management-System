from django.contrib.auth.models import Group,User
from rest_framework.test import APITestCase
from .models import Item
class Rules(APITestCase):
    def login_as(self,role):
        u=User.objects.create_user(role); u.groups.add(Group.objects.create(name=role)); self.client.force_authenticate(u)
    def test_anonymous_blocked(self):
        self.assertEqual(self.client.get('/api/employees/').status_code,403)
    def test_roles(self):
        self.login_as('Store')
        self.assertEqual(self.client.get('/api/employees/').status_code,403)
        self.assertEqual(self.client.get('/api/items/').status_code,200)
    def test_stock_never_negative(self):
        self.login_as('Store')
        Item.objects.create(name='Zip',category='A',unit='pcs',opening=5,min=1,cost=1)
        r=self.client.post('/api/moves/',{'date':'2026-12-26','item':'Zip','type':'OUT','qty':6},format='json')
        self.assertEqual(r.status_code,400)
        self.assertEqual(self.client.get('/api/moves/').data,[])
