#!/bin/bash

echo "🏠 Valencia Property Purchase Assistant"
echo "========================================"
echo ""

# Check if database exists
if [ ! -f "data/properties.db" ]; then
    echo "📊 Initializing database..."
    python backend/database/db_init.py
    echo ""
fi

echo "🚀 Starting Flask application..."
echo "📱 Access the app at: http://localhost:5000"
echo "📱 Or from your phone at: http://$(hostname -I | awk '{print $1}'):5000"
echo ""
echo "Press Ctrl+C to stop the server"
echo ""

python app.py
