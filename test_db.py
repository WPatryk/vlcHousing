"""
Quick test script to verify database and add sample data
"""
from backend.database.db_init import get_connection

def test_database():
    """Test database structure and add sample property"""
    conn = get_connection()
    cursor = conn.cursor()

    # Check tables exist
    cursor.execute("SELECT name FROM sqlite_master WHERE type='table'")
    tables = [row[0] for row in cursor.fetchall()]
    print("✓ Database tables created:")
    for table in tables:
        print(f"  - {table}")

    # Check glossary has terms
    cursor.execute("SELECT COUNT(*) FROM glossary")
    count = cursor.fetchone()[0]
    print(f"\n✓ Glossary has {count} Spanish terms pre-loaded")

    # Add a sample property
    cursor.execute("""
        INSERT INTO properties (
            title, source, price, neighborhood, total_sqm, bedrooms, bathrooms,
            has_elevator, has_parking, floor_number, community_fees,
            pros, cons
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        "Sample: Modern 2BR in Ruzafa",
        "idealista",
        250000,
        "Ruzafa",
        85,
        2,
        1,
        1,
        0,
        3,
        80,
        "- Great location\n- Recently renovated\n- Quiet street",
        "- No parking\n- Small bedrooms"
    ))

    property_id = cursor.lastrowid
    print(f"\n✓ Sample property added (ID: {property_id})")

    # Calculate price per sqm
    cursor.execute("""
        UPDATE properties
        SET price_per_sqm = price / total_sqm
        WHERE id = ?
    """, (property_id,))

    conn.commit()

    # Verify property
    cursor.execute("SELECT title, price, price_per_sqm FROM properties WHERE id = ?", (property_id,))
    prop = cursor.fetchone()
    print(f"  Title: {prop[0]}")
    print(f"  Price: €{prop[1]:,.2f}")
    print(f"  Price/m²: €{prop[2]:,.2f}")

    conn.close()
    print("\n✓ Database test completed successfully!")

if __name__ == '__main__':
    test_database()
