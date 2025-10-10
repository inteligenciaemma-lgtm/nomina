import asyncio
from leader import TeamLeader

async def create_my_app():
    leader = TeamLeader()

    # SOLO LE DICES AL LÍDER QUÉ NECESITAS
    await leader.create_app(
        "I need an e-commerce platform with shopping cart, "
        "payment processing, inventory management, and admin panel"
    )

if __name__ == "__main__":
    asyncio.run(create_my_app())