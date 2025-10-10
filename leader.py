#!/usr/bin/env python3
import os
import json
import yaml
import asyncio
from typing import Dict, List, Any
from datetime import datetime
import subprocess
from pathlib import Path

class TeamLeader:
    def __init__(self):
        self.load_team_configurations()
        self.project_context = {}
        self.task_queue = []
        self.completed_tasks = []

    def load_team_configurations(self):
        """Load all team member configurations"""
        self.team = {}
        configs_path = Path('.claude')

        # Load leader config
        with open(configs_path / 'team_leader.yaml', 'r') as f:
            self.leader_config = yaml.safe_load(f)

        # Load all team member configs
        team_configs = [
            'systems_analyst.yaml',
            'software_architect.yaml',
            'backend_developer.yaml',
            'frontend_developer.yaml',
            'uix_designer.yaml',
            'database_specialist.yaml',
            'qa_engineer.yaml'
        ]

        for config_file in team_configs:
            if (configs_path / config_file).exists():
                with open(configs_path / config_file, 'r') as f:
                    config = yaml.safe_load(f)
                    self.team[config['role']] = config

    async def create_app(self, app_description: str):
        """
        Main entry point - just tell the leader what app you want
        """
        print("=" * 60)
        print("🎯 TEAM LEADER: Project Received")
        print("=" * 60)
        print(f"\n📋 Project Request: {app_description}\n")

        # Leader analyzes and creates execution plan
        execution_plan = await self.analyze_and_plan(app_description)

        # Execute the plan
        result = await self.execute_plan(execution_plan)

        print("\n" + "=" * 60)
        print("✅ PROJECT COMPLETED!")
        print("=" * 60)

        return result

    async def analyze_and_plan(self, app_description: str):
        """
        Leader analyzes the request and creates a detailed execution plan
        """
        print("🤔 Leader: Analyzing project requirements...")

        leader_prompt = f"""
        As Team Leader, analyze this app request and create a detailed execution plan:

        PROJECT REQUEST: {app_description}

        Create a structured plan with:
        1. Project overview and scope
        2. Task breakdown for each team member
        3. Dependencies between tasks
        4. Execution order
        5. Integration points

        Format as JSON with structure:
        {{
            "project_name": "...",
            "overview": "...",
            "phases": [
                {{
                    "phase": "analysis",
                    "tasks": [
                        {{
                            "specialist": "systems_analyst",
                            "task": "...",
                            "output": "...",
                            "dependencies": []
                        }}
                    ]
                }}
            ]
        }}
        """

        # Execute with Claude
        plan = await self.call_claude(
            role="team_leader",
            prompt=leader_prompt
        )

        # For demo, using a structured plan
        execution_plan = {
            "project_name": self.extract_project_name(app_description),
            "overview": app_description,
            "phases": [
                {
                    "phase": "1_analysis",
                    "parallel": False,
                    "tasks": [
                        {
                            "specialist": "systems_analyst",
                            "task": f"Analyze requirements for: {app_description}. Create user stories, functional requirements, and use cases.",
                            "output": "requirements_doc"
                        }
                    ]
                },
                {
                    "phase": "2_architecture_design",
                    "parallel": True,
                    "tasks": [
                        {
                            "specialist": "software_architect",
                            "task": "Design system architecture, API structure, and technology stack based on requirements",
                            "output": "architecture_doc",
                            "needs": ["requirements_doc"]
                        },
                        {
                            "specialist": "uix_designer",
                            "task": "Create UI/UX designs, wireframes, and component library based on requirements",
                            "output": "design_system",
                            "needs": ["requirements_doc"]
                        },
                        {
                            "specialist": "database_specialist",
                            "task": "Design database schema, relationships, and optimization strategies",
                            "output": "database_schema",
                            "needs": ["requirements_doc"]
                        }
                    ]
                },
                {
                    "phase": "3_development",
                    "parallel": True,
                    "tasks": [
                        {
                            "specialist": "backend_developer",
                            "task": "Implement backend API, business logic, authentication, and integrations",
                            "output": "backend_code",
                            "needs": ["architecture_doc", "database_schema"]
                        },
                        {
                            "specialist": "frontend_developer",
                            "task": "Develop frontend application with all UI components and state management",
                            "output": "frontend_code",
                            "needs": ["design_system", "architecture_doc"]
                        }
                    ]
                },
                {
                    "phase": "4_integration_testing",
                    "parallel": False,
                    "tasks": [
                        {
                            "specialist": "qa_engineer",
                            "task": "Create and run tests, integrate components, verify functionality",
                            "output": "test_results",
                            "needs": ["backend_code", "frontend_code"]
                        }
                    ]
                },
                {
                    "phase": "5_finalization",
                    "parallel": False,
                    "tasks": [
                        {
                            "specialist": "team_leader",
                            "task": "Review all components, ensure integration, create deployment package",
                            "output": "final_project",
                            "needs": ["test_results"]
                        }
                    ]
                }
            ]
        }

        print("✅ Leader: Execution plan created")
        self.print_plan_summary(execution_plan)

        return execution_plan

    async def execute_plan(self, plan: Dict):
        """
        Execute the plan phase by phase
        """
        results = {}

        for phase in plan['phases']:
            print(f"\n{'='*50}")
            print(f"📍 PHASE: {phase['phase'].upper()}")
            print(f"{'='*50}")

            if phase['parallel']:
                # Execute tasks in parallel
                phase_results = await self.execute_parallel_tasks(phase['tasks'], results)
            else:
                # Execute tasks sequentially
                phase_results = await self.execute_sequential_tasks(phase['tasks'], results)

            results.update(phase_results)

        return results

    async def execute_parallel_tasks(self, tasks: List[Dict], context: Dict):
        """
        Execute multiple tasks in parallel
        """
        print("⚡ Executing tasks in parallel...")

        parallel_tasks = []
        for task in tasks:
            parallel_tasks.append(
                self.execute_specialist_task(task, context)
            )

        results = await asyncio.gather(*parallel_tasks)

        # Convert results to dict
        output_dict = {}
        for task, result in zip(tasks, results):
            output_dict[task['output']] = result

        return output_dict

    async def execute_sequential_tasks(self, tasks: List[Dict], context: Dict):
        """
        Execute tasks one by one
        """
        print("📝 Executing tasks sequentially...")

        results = {}
        for task in tasks:
            result = await self.execute_specialist_task(task, context)
            results[task['output']] = result

        return results

    async def execute_specialist_task(self, task: Dict, context: Dict):
        """
        Assign and execute a task with a specific specialist
        """
        specialist = task['specialist']
        task_description = task['task']

        # Prepare context from dependencies
        task_context = ""
        if 'needs' in task:
            for dependency in task['needs']:
                if dependency in context:
                    task_context += f"\n{dependency}:\n{context[dependency]}\n"

        # Build the complete prompt
        if task_context:
            full_prompt = f"""
            Based on this context:
            {task_context}

            Your task:
            {task_description}
            """
        else:
            full_prompt = task_description

        print(f"\n👤 {specialist.replace('_', ' ').title()}: Starting task...")
        print(f"   📋 Task: {task_description[:80]}...")

        # Call Claude with the specialist role
        result = await self.call_claude(
            role=specialist,
            prompt=full_prompt
        )

        # Save the output
        self.save_output(specialist, task['output'], result)

        print(f"   ✅ Completed: {task['output']}")

        return result

    async def call_claude(self, role: str, prompt: str):
        """
        Call Claude Code with specific role and prompt
        """
        # Build the command
        cmd = [
            "claude-code",
            "--config", f".claude/{role}.yaml",
            "--prompt", prompt
        ]

        # In production, this would actually call Claude Code:
        # result = subprocess.run(cmd, capture_output=True, text=True)
        # return result.stdout

        # For demo, simulate the response
        await asyncio.sleep(0.5)  # Simulate processing time

        # Return simulated results based on role
        simulated_results = {
            "systems_analyst": "Requirements analyzed: Authentication, CRUD operations, User management",
            "software_architect": "Architecture: Microservices, REST API, React frontend, PostgreSQL",
            "uix_designer": "Design: Modern UI with dashboard, responsive layout, dark mode",
            "database_specialist": "Schema: Users table, Sessions, Data relationships defined",
            "backend_developer": "Backend: Express.js API implemented with auth and endpoints",
            "frontend_developer": "Frontend: React app with components and state management",
            "qa_engineer": "Tests: All tests passing, 95% coverage achieved",
            "team_leader": "Project integrated and ready for deployment"
        }

        return simulated_results.get(role, f"Task completed by {role}")

    def save_output(self, specialist: str, output_name: str, content: str):
        """
        Save specialist output to project structure
        """
        # Create output directory
        output_dir = Path('project_output') / specialist
        output_dir.mkdir(parents=True, exist_ok=True)

        # Save the file
        output_file = output_dir / f"{output_name}.md"
        output_file.write_text(content)

    def print_plan_summary(self, plan: Dict):
        """
        Print a summary of the execution plan
        """
        print(f"\n📊 Execution Plan Summary:")
        print(f"   Project: {plan['project_name']}")
        print(f"   Phases: {len(plan['phases'])}")

        total_tasks = sum(len(phase['tasks']) for phase in plan['phases'])
        print(f"   Total Tasks: {total_tasks}")

        print(f"\n   Task Distribution:")
        task_count = {}
        for phase in plan['phases']:
            for task in phase['tasks']:
                specialist = task['specialist']
                task_count[specialist] = task_count.get(specialist, 0) + 1

        for specialist, count in task_count.items():
            print(f"      • {specialist.replace('_', ' ').title()}: {count} task(s)")

    def extract_project_name(self, description: str):
        """
        Extract a project name from the description
        """
        # Simple extraction - take first few words
        words = description.split()[:3]
        return "_".join(words).lower()

# Main execution function
async def main():
    leader = TeamLeader()

    # YOU JUST TELL THE LEADER WHAT YOU WANT!
    app_request = """
    I need a task management app with user authentication,
    ability to create projects, assign tasks to team members,
    set deadlines, track progress with a dashboard,
    send notifications, and generate reports
    """

    # Leader handles EVERYTHING
    result = await leader.create_app(app_request)

    print("\n📁 Project files generated in: ./project_output/")
    print("🚀 Ready to deploy!")

if __name__ == "__main__":
    asyncio.run(main())