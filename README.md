# Valencia Property Purchase Assistant

A comprehensive digital assistant to help purchase an apartment in Valencia, Spain. Built for EU citizens planning a residential property purchase with budget €200,000-320,000.

## 🎯 Purpose

This system serves as your centralized command center to:

- **Track & analyze** apartment listings in Valencia
- **Manage** the entire purchase timeline and requirements
- **Calculate** true costs and optimal financing scenarios
- **Navigate** Spanish bureaucracy with document templates and checklists
- **Support** data-driven decision making through scoring and comparison tools

## 🏗️ Project Structure

```
valencia-property-assistant/
├── app.py                          # Main Flask application
├── backend/
│   ├── calculators/
│   │   └── valencia_costs.py       # Purchase cost calculator
│   └── database/
│       ├── db_init.py              # Database initialization
│       └── schema.sql              # Database schema
├── templates/                      # HTML templates
│   ├── base.html
│   ├── index.html                  # Dashboard
│   ├── property_form.html          # Add property
│   ├── property_detail.html        # Property details
│   ├── cost_calculator.html        # Cost calculator
│   ├── compare.html                # Compare properties
│   └── neighborhoods.html          # Neighborhood guide
├── data/
│   └── properties.db               # SQLite database (created on first run)
└── requirements.txt                # Python dependencies
```

## 🚀 Quick Start

### Prerequisites

- Python 3.8 or higher
- pip (Python package manager)

### Installation

1. **Clone or navigate to the repository:**
   ```bash
   cd vlcHousing
   ```

2. **Create a virtual environment (recommended):**
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

3. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

4. **Initialize the database:**
   ```bash
   python backend/database/db_init.py
   ```

5. **Run the application:**
   ```bash
   python app.py
   ```

6. **Open your browser:**
   ```
   http://localhost:5000
   ```

## 📊 Features

### Property Management
- **Add Properties**: Manual input form for properties from Idealista, Fotocasa, etc.
- **Track Status**: interested → visited → offer made → rejected/purchased
- **Store Details**: Price, size, bedrooms, bathrooms, features, photos, agent contacts
- **Take Notes**: Pros, cons, and private notes for each property

### 🚀 One-Click Property Import (NEW!)
- **Bookmarklet Tool**: Import properties from Idealista with one click
- **Auto-Extract Data**: Automatically fills in price, size, features, location, and more
- **3-Second Import**: What took 5+ minutes now takes 3 seconds
- **No Anti-Scraping Issues**: Works on any property site (legal and ethical)
- **See SCRAPER_GUIDE.md** for full documentation

### Financial Calculations
- **Total Purchase Cost**: Includes 10% ITP tax (Valencia), notary, registry, gestoría
- **Mortgage Scenarios**: Calculate monthly payments for different loan amounts
- **Monthly Budget**: Mortgage + community fees + IBI + utilities + insurance
- **Multiple Scenarios**: Save and compare different financing options per property

### Property Comparison
- **Side-by-Side View**: Compare 2+ properties across all key metrics
- **Visual Highlights**: Best values highlighted in each category
- **Easy Selection**: Check properties from dashboard and click "Compare"

### Neighborhood Intelligence
- Track preferences for Valencia neighborhoods (Ruzafa, Benimaclet, etc.)
- Store commute times, amenities, price trends
- Built-in guide for popular neighborhoods

## 💡 Usage Guide

### Adding Your First Property

1. Click **"Add Property"** from the dashboard
2. Fill in basic information:
   - Title (e.g., "Modern 2BR in Ruzafa")
   - Source (Idealista, Fotocasa, etc.)
   - Price and size
3. Add location details and features
4. Save property

### Calculating Purchase Costs

1. Open a property detail page
2. Click **"Calculate Costs"**
3. Enter:
   - Purchase price (pre-filled from property)
   - Mortgage amount (if taking a loan)
   - Interest rate (current rates: 3-4.5%)
   - Monthly costs (community fees, IBI)
4. Click **"Calculate & Save Scenario"**

This will show you:
- **Total purchase cost** including all taxes and fees
- **Cash needed** at closing
- **Monthly mortgage payment**
- **Total monthly costs** of ownership

### Comparing Properties

1. From the dashboard, check the boxes next to 2+ properties
2. Click **"Compare Selected"**
3. Review side-by-side comparison
4. Better values are highlighted in green

## 📈 Valencia Purchase Cost Breakdown

When buying property in Valencia (second-hand):

| Cost Item | Rate | Example (€250,000) |
|-----------|------|-------------------|
| **Purchase Price** | - | €250,000 |
| **ITP Tax** | 10% | €25,000 |
| **Notary Fees** | ~0.3% | €750 |
| **Registry Fees** | ~0.2% | €500 |
| **Gestoría** | €300-900 | €600 |
| **Mortgage Fees** | ~1-2% of loan | €2,700 (for €200k loan) |
| **TOTAL CASH NEEDED** | - | **€79,550** |

### Key Spanish Terms

| Spanish | English | Notes |
|---------|---------|-------|
| **NIE** | Foreign Identity Number | Required for all legal transactions |
| **ITP** | Property Transfer Tax | 10% in Valencia (second-hand) |
| **IBI** | Property Tax | Annual, paid to municipality |
| **Nota Simple** | Property Registry Extract | Shows ownership & legal status |
| **Gestoría** | Administrative Agency | Handles bureaucratic procedures |
| **Trastero** | Storage Room | Usually in basement |
| **Comunidad** | Community Fees | Monthly building maintenance |
| **Superficie Útil** | Usable Area | Floor space excluding walls |

## 🗺️ Recommended Workflow

### Phase 1: Research (Months 1-3)
1. Add 20-30 properties to database from Idealista/Fotocasa
2. Research neighborhoods and update preferences
3. Run cost calculations to understand total budget
4. Compare properties to identify best value areas

### Phase 2: Viewing (Months 4-9)
1. Schedule viewings for top properties
2. Update status to "visited"
3. Add viewing notes (impressions, concerns)
4. Refine search based on real visits

### Phase 3: Decision (Months 10-12)
1. Compare final 3-5 properties
2. Run multiple financial scenarios
3. Make offers on top choices
4. Track document requirements

### Phase 4: Purchase (Months 13-18)
1. Update status to "offer_made"
2. Prepare required documents (NIE, bank account)
3. Coordinate with lawyer and gestoría
4. Complete purchase

## 🔧 Customization

### Scoring Preferences

Edit scoring weights in the database to match your priorities:

```sql
UPDATE scoring_preferences SET
    weight_location = 30,  -- More important
    weight_price = 20,
    weight_features = 20,
    weight_condition = 15,
    weight_building = 10,
    weight_costs = 5       -- Less important
WHERE id = 1;
```

### Adding Neighborhoods

```sql
INSERT INTO neighborhoods (name, district, atmosphere, avg_price_per_sqm, notes)
VALUES (
    'Ruzafa',
    'L''Eixample',
    'lively',
    3500,
    'Trendy neighborhood with great restaurants. Can be noisy on weekends.'
);
```

## 🛠️ Advanced Features (Future)

The current MVP includes core functionality. Planned additions:

- [ ] Automated scoring based on your preferences
- [ ] Price trend tracking over time
- [ ] Document checklist and timeline milestones
- [ ] Photo storage and annotations
- [ ] Export capabilities (PDF reports)
- [ ] Currency conversion (if income in non-EUR)
- [ ] Renovation cost estimator
- [ ] Rental potential calculator

## 📱 Mobile Usage

The interface is mobile-responsive! Access on your phone during property viewings:
1. Open `http://[your-ip]:5000` from your phone
2. View property details
3. Update status after viewings
4. Add quick notes

## 🔒 Data & Privacy

- **100% Local**: All data stored in SQLite database on your machine
- **No Cloud**: No data sent to external services
- **GDPR Compliant**: Your personal property search data stays private
- **Backup**: Recommended to backup `data/properties.db` regularly

### Backup Command

```bash
cp data/properties.db data/properties_backup_$(date +%Y%m%d).db
```

## 🆘 Troubleshooting

### Database Error
```bash
# Reinitialize database
python backend/database/db_init.py
```

### Port Already in Use
```python
# Edit app.py, change port:
app.run(debug=True, host='0.0.0.0', port=5001)
```

### Can't Access from Phone
```bash
# Make sure you're on the same WiFi network
# Find your computer's IP address:
# Linux/Mac: ifconfig | grep inet
# Windows: ipconfig
# Then access: http://[your-ip]:5000
```

## 🎓 Learning Resources

**Understanding Spanish Property Purchase:**
- [Kyero Guide](https://www.kyero.com/guides/spain/buying-process)
- [Idealista Blog](https://www.idealista.com/en/news/)
- [Valencia City Guide](https://www.valencia.es/)

**Current Mortgage Rates (2024-2025):**
- Santander: 3.5-4.2%
- BBVA: 3.4-4.0%
- CaixaBank: 3.6-4.3%
- Sabadell: 3.5-4.1%

*Rates vary based on LTV ratio, fixed vs variable, and personal circumstances*

## 💬 Tips from Experience

1. **Don't rush**: You have 12-18 months. Use the time wisely.
2. **Track everything**: Even properties you reject teach you what you want.
3. **Calculate total cost**: A "cheap" property with high fees may cost more than a pricier one.
4. **Visit neighborhoods**: Stats can't replace walking around at different times of day.
5. **Learn key Spanish terms**: Agents appreciate the effort and you'll understand better.
6. **Get NIE early**: It takes 4-6 weeks and you need it for everything.
7. **Budget for extras**: Always add 10-15% buffer for unexpected costs.

## 📊 Success Metrics

By Q1 2026, you should have:
- ✅ 50-100 properties tracked
- ✅ 10-15 properties visited
- ✅ 3-5 favorite neighborhoods identified
- ✅ Clear understanding of total budget
- ✅ NIE and Spanish bank account secured
- ✅ 2-3 serious candidates for offers

## 🤝 Contributing

This is a personal project, but feel free to:
- Fork and customize for your own property search
- Suggest features or improvements
- Share your experience using it

## 📄 License

Personal use project - use and modify as needed for your property search!

---

**Budget**: €200,000 - €320,000
**Timeline**: Q3 2026 - Q2 2027
**Location**: Valencia, Spain 🍊

*¡Buena suerte con tu búsqueda de piso!* (Good luck with your apartment search!)
