FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
RUN useradd -r app
USER app
CMD ["sh","-c","python manage.py migrate && python manage.py setup_erp && gunicorn config.wsgi -b 0.0.0.0:8000 -w 3"]
