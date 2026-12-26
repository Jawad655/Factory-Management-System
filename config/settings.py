import os
from pathlib import Path
BASE_DIR=Path(__file__).resolve().parent.parent
env=os.environ.get
SECRET_KEY=os.environ['SECRET_KEY']
DEBUG=env('DEBUG')=='1'
ALLOWED_HOSTS=env('ALLOWED_HOSTS','localhost,127.0.0.1').split(',')
INSTALLED_APPS=['django.contrib.auth','django.contrib.contenttypes','django.contrib.sessions','rest_framework','erp']
MIDDLEWARE=['django.middleware.security.SecurityMiddleware','whitenoise.middleware.WhiteNoiseMiddleware','django.contrib.sessions.middleware.SessionMiddleware','django.middleware.common.CommonMiddleware','django.middleware.csrf.CsrfViewMiddleware','django.contrib.auth.middleware.AuthenticationMiddleware','django.middleware.clickjacking.XFrameOptionsMiddleware']
ROOT_URLCONF='config.urls'
DATABASES={'default':{'ENGINE':'django.db.backends.postgresql','NAME':env('DB_NAME','erp'),'USER':env('DB_USER','erp'),'PASSWORD':env('DB_PASSWORD',''),'HOST':env('DB_HOST','localhost'),'PORT':env('DB_PORT','5432')}}
WHITENOISE_ROOT=BASE_DIR/'frontend'
WHITENOISE_INDEX_FILE=True
STATIC_URL='/static/'
TIME_ZONE='Asia/Karachi'
USE_TZ=True
DEFAULT_AUTO_FIELD='django.db.models.BigAutoField'
AUTH_PASSWORD_VALIDATORS=[{'NAME':'django.contrib.auth.password_validation.'+n} for n in ['MinimumLengthValidator','CommonPasswordValidator','NumericPasswordValidator']]
SESSION_COOKIE_AGE=8*3600
SESSION_COOKIE_SECURE=CSRF_COOKIE_SECURE=env('HTTPS')=='1'
CSRF_TRUSTED_ORIGINS=[x for x in env('CSRF_ORIGINS','').split(',') if x]
REST_FRAMEWORK={'DEFAULT_AUTHENTICATION_CLASSES':['rest_framework.authentication.SessionAuthentication'],'DEFAULT_PERMISSION_CLASSES':['rest_framework.permissions.IsAuthenticated'],'DEFAULT_RENDERER_CLASSES':['rest_framework.renderers.JSONRenderer'],'COERCE_DECIMAL_TO_STRING':False,'TIME_FORMAT':'%H:%M','DEFAULT_THROTTLE_RATES':{'anon':'10/min'}}
