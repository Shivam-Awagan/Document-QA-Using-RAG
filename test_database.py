
from sqlalchemy import text
from database.db import engine

try:
    # Connect to PostgreSQL and check its version
    with engine.connect() as connection:
        result = connection.execute(text("SELECT version()"))

        print("PostgreSQL connected successfully!")
        print(result.scalar())

except Exception as error:
    print("Database connection failed:")
    print(error)
