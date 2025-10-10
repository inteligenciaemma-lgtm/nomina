#!/bin/bash

# claude-team command
if [ "$1" == "create" ]; then
    shift
    APP_DESCRIPTION="$@"

    echo "🚀 Starting Claude Team Development"
    echo "=================================="
    echo "Request: $APP_DESCRIPTION"
    echo ""

    python3 -c "
import asyncio
from leader import TeamLeader

async def run():
    leader = TeamLeader()
    await leader.create_app('$APP_DESCRIPTION')

asyncio.run(run())
"
fi

if [ "$1" == "status" ]; then
    echo "📊 Checking project status..."
    ls -la project_output/
fi

if [ "$1" == "clean" ]; then
    echo "🧹 Cleaning project output..."
    rm -rf project_output/
fi