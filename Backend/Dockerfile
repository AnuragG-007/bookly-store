# Step 1: Base Image
FROM python:3.11-slim

# Step 2: Environment variables
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

# Step 3: System dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

# Step 4: Work Directory
WORKDIR /app

# Step 5: Install dependencies
COPY requirements.txt /app/
RUN pip install --no-cache-dir -r requirements.txt

# Step 6: Copy source code
COPY . /app/

# Apply migrations at startup, when the database credentials are available.
EXPOSE 8000
CMD ["/bin/sh", "-c", "python manage.py migrate --noinput && exec gunicorn --bind \"0.0.0.0:${PORT:-8000}\" config.wsgi:application"]
