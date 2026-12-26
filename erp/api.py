from django.contrib.auth import authenticate,login,logout
from django.db import transaction
from django.db.models import Sum,F,ProtectedError
from django.views.decorators.csrf import ensure_csrf_cookie,csrf_protect
from rest_framework import serializers,viewsets,permissions
from rest_framework.decorators import api_view,permission_classes,throttle_classes
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle
from . import models as M

HR={'HR'}; SALES={'Sales'}; STORE={'Store'}; ALL=HR|SALES|STORE
# table: (model, read roles, write roles). Admin aur Manager ko sab allowed.
TABLES={'items':(M.Item,ALL,STORE),'moves':(M.Move,STORE,STORE),'suppliers':(M.Supplier,STORE,STORE),
'departments':(M.Department,HR,HR),'employees':(M.Employee,HR,HR),'advances':(M.Advance,HR,HR),'performance':(M.Performance,HR,HR),
'attendance':(M.Attendance,HR,HR),'leaves':(M.Leave,HR,HR),'shifts':(M.Shift,HR|STORE,HR),'holidays':(M.Holiday,ALL,HR),
'sales':(M.Sale,SALES,SALES),'expenses':(M.Expense,set(),set()),'customers':(M.Customer,SALES,SALES),
'production':(M.Production,STORE,STORE),'orders':(M.Order,SALES,SALES)}
STOCK={'items','moves','sales','production'}

def role(u):
    if u.is_superuser: return 'Admin'
    g=u.groups.first()
    return g.name if g else 'None'
def allowed(u,table,write=False):
    return role(u) in {'Admin','Manager'}|TABLES[table][2 if write else 1]

def stock():
    def total(qs,key,expr='qty'): return {r[key]:r['t'] for r in qs.values(key).annotate(t=Sum(expr)).order_by()}
    inn=total(M.Move.objects.filter(type='IN'),'item'); out=total(M.Move.objects.filter(type='OUT'),'item')
    sold=total(M.Sale.objects,'item'); made=total(M.Production.objects,'product',F('produced')-F('rejected'))
    res={}
    for i in M.Item.objects.all():
        a=inn.get(i.id,0)+made.get(i.id,0); b=out.get(i.id,0)+sold.get(i.id,0)
        res[i.id]={'in':a,'out':b,'stock':i.opening+a-b}
    return res

def serializer(model):
    related={f.name:serializers.SlugRelatedField(slug_field='name',queryset=f.related_model.objects.all()) for f in model._meta.fields if f.is_relation}
    times=[f.name for f in model._meta.fields if f.get_internal_type()=='TimeField']
    def internal(self,data):
        data={**data,**{t:None for t in times if data.get(t)==''}}
        return serializers.ModelSerializer.to_internal_value(self,data)
    Meta=type('Meta',(),{'model':model,'fields':'__all__'})
    return type(model.__name__+'S',(serializers.ModelSerializer,),{**related,'Meta':Meta,'to_internal_value':internal})

class RolePermission(permissions.BasePermission):
    def has_permission(self,request,view):
        return request.user.is_authenticated and allowed(request.user,view.table,request.method not in permissions.SAFE_METHODS)

class Base(viewsets.ModelViewSet):
    permission_classes=[RolePermission]
    def guarded(self,action):
        with transaction.atomic():
            if self.table in STOCK: list(M.Item.objects.select_for_update())  # ek waqt mein ek stock change
            action()
            if self.table in STOCK:
                if any(v['stock']<0 for v in stock().values()):
                    raise ValidationError({'stock':'Stock kam hai: entry stock ko minus mein le jayegi.'})
    def perform_create(self,s): self.guarded(s.save)
    def perform_update(self,s): self.guarded(s.save)
    def perform_destroy(self,obj):
        try: self.guarded(obj.delete)
        except ProtectedError: raise ValidationError({'record':'Is se judi entries mojood hain, delete nahi ho sakta.'})

def viewset(name):
    model=TABLES[name][0]
    return type(name,(Base,),{'table':name,'queryset':model.objects.all(),'serializer_class':serializer(model)})

@ensure_csrf_cookie
@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def data(request):
    u=request.user
    if not u.is_authenticated: return Response({'user':None})
    out={t:serializer(c[0])(c[0].objects.all(),many=True).data if allowed(u,t) else [] for t,c in TABLES.items()}
    s=stock()
    for row in out['items']: row.update(s[row['id']])
    return Response({'user':u.username,'role':role(u),'read':[t for t in TABLES if allowed(u,t)],'write':[t for t in TABLES if allowed(u,t,True)],'data':out})

@csrf_protect
@api_view(['POST'])
@permission_classes([permissions.AllowAny])
@throttle_classes([AnonRateThrottle])
def sign_in(request):
    u=authenticate(request,username=request.data.get('username'),password=request.data.get('password'))
    if not u: return Response({'detail':'Ghalat username ya password'},status=400)
    login(request,u); return Response({'ok':True})

@api_view(['POST'])
def sign_out(request):
    logout(request); return Response({'ok':True})
