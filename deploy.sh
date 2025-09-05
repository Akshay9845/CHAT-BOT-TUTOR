#!/bin/bash

# AI Tutor Deployment Script
# Production-ready deployment with monitoring

echo "🚀 Starting AI Tutor Deployment..."

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed. Please install Docker first."
    exit 1
fi

# Check if Docker Compose is installed
if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose is not installed. Please install Docker Compose first."
    exit 1
fi

# Create necessary directories
mkdir -p uploads processed logs ssl

# Set permissions
chmod 755 uploads processed logs

# Build and start services
echo "🔨 Building Docker images..."
docker-compose build

echo "🌟 Starting services..."
docker-compose up -d

# Wait for services to be ready
echo "⏳ Waiting for services to start..."
sleep 10

# Health check
echo "🔍 Performing health check..."
if curl -f http://localhost:5003/health > /dev/null 2>&1; then
    echo "✅ AI Tutor is running successfully!"
    echo "🌐 Access the application at: http://localhost:5003"
    echo "📊 Admin dashboard at: http://localhost:5003/admin"
    echo "📋 Health check at: http://localhost:5003/health"
else
    echo "❌ Health check failed. Checking logs..."
    docker-compose logs ai-tutor
    exit 1
fi

# Display running containers
echo "📦 Running containers:"
docker-compose ps

echo "🎉 Deployment completed successfully!"
echo ""
echo "📝 Next steps:"
echo "1. Set your Gemini API key: export GEMINI_API_KEY='your-key'"
echo "2. Monitor logs: docker-compose logs -f ai-tutor"
echo "3. Stop services: docker-compose down"
echo "4. Update application: git pull && docker-compose up -d --build"