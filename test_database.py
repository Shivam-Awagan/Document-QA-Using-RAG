
from sqlalchemy import text
from database.db import engine

try:
    # Connect to MySQL and check its version
    with engine.connect() as connection:
        result = connection.execute(text("SELECT version()"))

        print("MySQL connected successfully!")
        print(result.scalar())

except Exception as error:
    print("Database connection failed:")
    print(error)