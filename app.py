"""
Valencia Property Purchase Assistant - Main Flask Application
"""
from flask import Flask, render_template, request, redirect, url_for, jsonify, flash
import sqlite3
import json
from datetime import datetime
from backend.database.db_init import get_connection, init_database, DB_PATH
from backend.calculators.valencia_costs import ValenciaCostCalculator
import os

app = Flask(__name__)
app.secret_key = 'valencia-property-secret-key-change-in-production'

# Initialize database if it doesn't exist
if not os.path.exists(DB_PATH):
    init_database()


@app.route('/')
def index():
    """Main dashboard - property list"""
    conn = get_connection()
    cursor = conn.cursor()

    # Get all properties with basic info
    cursor.execute("""
        SELECT
            id, title, neighborhood, price, total_sqm, bedrooms, bathrooms,
            status, personal_score, calculated_score, created_at,
            has_elevator, has_parking, floor_number, community_fees
        FROM properties
        ORDER BY created_at DESC
    """)

    properties = [dict(row) for row in cursor.fetchall()]
    conn.close()

    # Count by status
    status_counts = {}
    for prop in properties:
        status = prop['status']
        status_counts[status] = status_counts.get(status, 0) + 1

    return render_template('index.html',
                         properties=properties,
                         status_counts=status_counts)


@app.route('/property/new', methods=['GET', 'POST'])
def new_property():
    """Add new property"""
    if request.method == 'POST':
        # Get form data
        data = request.form

        conn = get_connection()
        cursor = conn.cursor()

        # Insert property
        cursor.execute("""
            INSERT INTO properties (
                title, source, source_url, reference_code,
                price, address, neighborhood, district, postal_code,
                floor_number, property_type, total_sqm, useful_sqm,
                bedrooms, bathrooms,
                has_elevator, has_parking, has_storage_room, has_terrace,
                has_balcony, has_ac, has_heating, is_exterior, is_furnished,
                building_year, building_condition, energy_rating,
                community_fees, ibi_annual,
                agent_name, agent_phone, agent_email,
                private_notes, pros, cons
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            data.get('title'),
            data.get('source'),
            data.get('source_url'),
            data.get('reference_code'),
            float(data.get('price', 0)),
            data.get('address'),
            data.get('neighborhood'),
            data.get('district'),
            data.get('postal_code'),
            int(data.get('floor_number', 0)) if data.get('floor_number') else None,
            data.get('property_type', 'apartment'),
            float(data.get('total_sqm', 0)) if data.get('total_sqm') else None,
            float(data.get('useful_sqm', 0)) if data.get('useful_sqm') else None,
            int(data.get('bedrooms', 0)) if data.get('bedrooms') else None,
            float(data.get('bathrooms', 0)) if data.get('bathrooms') else None,
            1 if data.get('has_elevator') else 0,
            1 if data.get('has_parking') else 0,
            1 if data.get('has_storage_room') else 0,
            1 if data.get('has_terrace') else 0,
            1 if data.get('has_balcony') else 0,
            1 if data.get('has_ac') else 0,
            1 if data.get('has_heating') else 0,
            1 if data.get('is_exterior') else 0,
            1 if data.get('is_furnished') else 0,
            int(data.get('building_year')) if data.get('building_year') else None,
            data.get('building_condition'),
            data.get('energy_rating'),
            float(data.get('community_fees', 0)) if data.get('community_fees') else None,
            float(data.get('ibi_annual', 0)) if data.get('ibi_annual') else None,
            data.get('agent_name'),
            data.get('agent_phone'),
            data.get('agent_email'),
            data.get('private_notes'),
            data.get('pros'),
            data.get('cons')
        ))

        property_id = cursor.lastrowid

        # Calculate price per sqm if possible
        if data.get('total_sqm') and float(data.get('total_sqm', 0)) > 0:
            price_per_sqm = float(data.get('price', 0)) / float(data.get('total_sqm'))
            cursor.execute("UPDATE properties SET price_per_sqm = ? WHERE id = ?",
                         (price_per_sqm, property_id))

        conn.commit()
        conn.close()

        flash(f'Property "{data.get("title")}" added successfully!', 'success')
        return redirect(url_for('property_detail', property_id=property_id))

    # GET request - show form
    return render_template('property_form.html')


@app.route('/property/<int:property_id>')
def property_detail(property_id):
    """View property details"""
    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute("SELECT * FROM properties WHERE id = ?", (property_id,))
    property_data = cursor.fetchone()

    if not property_data:
        flash('Property not found', 'error')
        return redirect(url_for('index'))

    property_dict = dict(property_data)

    # Get financial scenarios
    cursor.execute("""
        SELECT * FROM financial_scenarios
        WHERE property_id = ?
        ORDER BY created_at DESC
    """, (property_id,))
    scenarios = [dict(row) for row in cursor.fetchall()]

    # Get viewings
    cursor.execute("""
        SELECT * FROM viewings
        WHERE property_id = ?
        ORDER BY viewing_date DESC
    """, (property_id,))
    viewings = [dict(row) for row in cursor.fetchall()]

    conn.close()

    return render_template('property_detail.html',
                         property=property_dict,
                         scenarios=scenarios,
                         viewings=viewings)


@app.route('/property/<int:property_id>/calculate', methods=['GET', 'POST'])
def calculate_costs(property_id):
    """Calculate purchase costs for a property"""
    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute("SELECT * FROM properties WHERE id = ?", (property_id,))
    property_data = cursor.fetchone()

    if not property_data:
        return jsonify({'error': 'Property not found'}), 404

    property_dict = dict(property_data)

    if request.method == 'POST':
        data = request.form

        # Get calculation parameters
        purchase_price = float(data.get('purchase_price', property_dict['price']))
        is_new = data.get('is_new_property') == 'on'
        mortgage_amount = float(data.get('mortgage_amount', 0))

        # Calculate costs
        calc = ValenciaCostCalculator(purchase_price)
        costs = calc.calculate_total_purchase_cost(
            is_new_property=is_new,
            mortgage_amount=mortgage_amount if mortgage_amount > 0 else None
        )

        # Calculate mortgage payment if needed
        mortgage_details = None
        if mortgage_amount > 0:
            annual_rate = float(data.get('interest_rate', 3.5))
            term_years = int(data.get('term_years', 25))
            mortgage_details = calc.calculate_mortgage_payment(
                mortgage_amount, annual_rate, term_years
            )

        # Calculate monthly costs
        monthly_costs = calc.calculate_monthly_costs(
            mortgage_payment=mortgage_details['monthly_payment'] if mortgage_details else 0,
            community_fees=float(data.get('community_fees', property_dict.get('community_fees', 0) or 0)),
            ibi_annual=float(data.get('ibi_annual', property_dict.get('ibi_annual', 0) or 0)),
            utilities_estimate=float(data.get('utilities_estimate', 150)),
            insurance_monthly=float(data.get('insurance_monthly', 30))
        )

        # Save scenario
        scenario_name = data.get('scenario_name', f"Scenario {datetime.now().strftime('%Y-%m-%d %H:%M')}")

        cursor.execute("""
            INSERT INTO financial_scenarios (
                property_id, scenario_name,
                purchase_price, itp_tax, notary_fee, registry_fee, gestoria_fee,
                other_fees, total_purchase_cost,
                mortgage_amount, mortgage_percentage, interest_rate, term_years, monthly_payment,
                downpayment, total_cash_needed,
                monthly_community, monthly_ibi, monthly_utilities, monthly_insurance,
                total_monthly_cost
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            property_id,
            scenario_name,
            purchase_price,
            costs.get('itp', 0),
            costs['notary_fee'],
            costs['registry_fee'],
            costs['gestoria_fee'],
            costs.get('mortgage_fees_total', 0),
            costs['total_purchase_cost'],
            mortgage_amount if mortgage_amount > 0 else None,
            (mortgage_amount / purchase_price * 100) if mortgage_amount > 0 else None,
            float(data.get('interest_rate', 0)) if mortgage_amount > 0 else None,
            int(data.get('term_years', 0)) if mortgage_amount > 0 else None,
            mortgage_details['monthly_payment'] if mortgage_details else None,
            costs.get('downpayment', 0),
            costs['total_cash_needed'],
            float(data.get('community_fees', 0)),
            float(data.get('ibi_annual', 0)) / 12,
            float(data.get('utilities_estimate', 150)),
            float(data.get('insurance_monthly', 30)),
            monthly_costs['total_monthly']
        ))

        conn.commit()
        conn.close()

        flash(f'Financial scenario "{scenario_name}" saved successfully!', 'success')
        return redirect(url_for('property_detail', property_id=property_id))

    conn.close()

    # GET request - show calculator form
    return render_template('cost_calculator.html', property=property_dict)


@app.route('/compare')
def compare_properties():
    """Compare multiple properties side-by-side"""
    property_ids = request.args.getlist('ids')

    if not property_ids:
        flash('Select properties to compare', 'info')
        return redirect(url_for('index'))

    conn = get_connection()
    cursor = conn.cursor()

    properties = []
    for pid in property_ids:
        cursor.execute("SELECT * FROM properties WHERE id = ?", (pid,))
        prop = cursor.fetchone()
        if prop:
            properties.append(dict(prop))

    conn.close()

    return render_template('compare.html', properties=properties)


@app.route('/api/import-property', methods=['POST'])
def import_property():
    """Import property data from browser extension/bookmarklet"""
    try:
        data = request.get_json()

        if not data:
            return jsonify({'success': False, 'error': 'No data received'}), 400

        conn = get_connection()
        cursor = conn.cursor()

        # Insert property with scraped data
        cursor.execute("""
            INSERT INTO properties (
                title, source, source_url, reference_code,
                price, address, neighborhood, district, postal_code,
                floor_number, property_type, total_sqm, useful_sqm,
                bedrooms, bathrooms,
                has_elevator, has_parking, has_storage_room, has_terrace,
                has_balcony, has_ac, has_heating, is_exterior,
                building_year, building_condition, energy_rating,
                community_fees, agent_name, agent_phone,
                private_notes
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            data.get('title', 'Imported Property'),
            data.get('source', 'idealista'),
            data.get('source_url'),
            data.get('reference_code'),
            float(data.get('price', 0)),
            data.get('address'),
            data.get('neighborhood'),
            data.get('district'),
            data.get('postal_code'),
            int(data.get('floor_number')) if data.get('floor_number') is not None else None,
            data.get('property_type', 'apartment'),
            float(data.get('total_sqm', 0)) if data.get('total_sqm') else None,
            float(data.get('useful_sqm', 0)) if data.get('useful_sqm') else None,
            int(data.get('bedrooms', 0)) if data.get('bedrooms') else None,
            float(data.get('bathrooms', 0)) if data.get('bathrooms') else None,
            1 if data.get('has_elevator') else 0,
            1 if data.get('has_parking') else 0,
            1 if data.get('has_storage_room') else 0,
            1 if data.get('has_terrace') else 0,
            1 if data.get('has_balcony') else 0,
            1 if data.get('has_ac') else 0,
            1 if data.get('has_heating') else 0,
            1 if data.get('is_exterior') else 0,
            int(data.get('building_year')) if data.get('building_year') else None,
            data.get('building_condition'),
            data.get('energy_rating'),
            float(data.get('community_fees', 0)) if data.get('community_fees') else None,
            data.get('agent_name'),
            data.get('agent_phone'),
            data.get('description', '')  # Store description as private notes
        ))

        property_id = cursor.lastrowid

        # Calculate price per sqm if possible
        if data.get('total_sqm') and float(data.get('total_sqm', 0)) > 0:
            price_per_sqm = float(data.get('price', 0)) / float(data.get('total_sqm'))
            cursor.execute("UPDATE properties SET price_per_sqm = ? WHERE id = ?",
                         (price_per_sqm, property_id))

        conn.commit()
        conn.close()

        return jsonify({
            'success': True,
            'property_id': property_id,
            'message': f'Property "{data.get("title", "Imported Property")}" imported successfully!'
        })

    except Exception as e:
        print(f"Error importing property: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/property/<int:property_id>/status', methods=['POST'])
def update_status(property_id):
    """Update property status via API"""
    data = request.get_json()
    new_status = data.get('status')

    valid_statuses = ['interested', 'visited', 'offer_made', 'rejected', 'purchased']
    if new_status not in valid_statuses:
        return jsonify({'error': 'Invalid status'}), 400

    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute("""
        UPDATE properties
        SET status = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
    """, (new_status, property_id))

    conn.commit()
    conn.close()

    return jsonify({'success': True, 'status': new_status})


@app.route('/bookmarklet')
def bookmarklet():
    """Bookmarklet installer page"""
    from backend.data_collector.extractors import get_bookmarklet_code

    # Get the JavaScript code
    js_code = get_bookmarklet_code()

    # Create bookmarklet URL
    bookmarklet_url = f"javascript:{js_code}"

    return render_template('bookmarklet.html', bookmarklet_code=bookmarklet_url)


@app.route('/neighborhoods')
def neighborhoods():
    """Neighborhood information page"""
    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute("SELECT * FROM neighborhoods ORDER BY name")
    neighborhoods = [dict(row) for row in cursor.fetchall()]

    conn.close()

    return render_template('neighborhoods.html', neighborhoods=neighborhoods)


@app.template_filter('currency')
def currency_filter(value):
    """Format value as EUR currency"""
    if value is None:
        return '€0.00'
    return f"€{value:,.2f}"


@app.template_filter('percentage')
def percentage_filter(value):
    """Format value as percentage"""
    if value is None:
        return '0%'
    return f"{value:.1f}%"


if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
