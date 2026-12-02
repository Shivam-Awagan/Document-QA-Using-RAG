
from database.db import engine, Base

# Import models so SQLAlchemy registers all tables
from database.models import User, Chat, Message, Document

try:
    # Create all tables defined in models.py
    Base.metadata.create_all(bind=engine)

    print("All database tables created successfully!")

    # Display registered table names
    print("Created tables:")

    for table_name in Base.metadata.tables.keys():
        print("-", table_name)

except Exception as error:
    print("Error creating tables:", error)
