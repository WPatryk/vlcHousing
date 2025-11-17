# Quick Start Guide

Get up and running in 5 minutes!

## Setup (First Time Only)

```bash
# 1. Install Python dependencies
pip install -r requirements.txt

# 2. Initialize database
python backend/database/db_init.py

# 3. Start the application
python app.py
```

## Daily Usage

```bash
# Start the app
python app.py

# Or use the startup script
./start.sh
```

Then open: **http://localhost:5000**

## Common Tasks

### Adding a Property from Idealista

1. Open Idealista listing
2. In the app, click **"Add Property"**
3. Copy/paste:
   - Title
   - URL
   - Reference code
   - Price
   - Size (m²)
   - Bedrooms/bathrooms
   - Floor number
   - Features (elevator, parking, AC, etc.)
   - Community fees
   - Agent contact
4. Add your notes in Pros/Cons
5. Click **"Save Property"**

### Calculating True Cost

1. Open property detail page
2. Click **"Calculate Costs"**
3. Enter:
   - Mortgage amount (if any)
   - Interest rate (check current bank rates)
   - Monthly costs
4. Click **"Calculate & Save Scenario"**

You'll see:
- **Total cash needed at closing**
- **Monthly mortgage payment**
- **Total monthly ownership cost**

### Comparing Properties

1. From dashboard, check boxes next to 2+ properties
2. Click **"Compare Selected"**
3. Review side-by-side comparison

### Updating Status After Viewing

1. Visit property detail page
2. Use the status dropdown:
   - **Interested** → Not yet visited
   - **Visited** → You've seen it
   - **Offer Made** → You made an offer
   - **Rejected** → Not interested anymore
   - **Purchased** → Congratulations! 🎉

## Test the Calculator

Try the cost calculator standalone:

```bash
python backend/calculators/valencia_costs.py
```

This will show you example calculations for a €250,000 property with 80% mortgage.

## Valencia Property Search Websites

**Main Sites:**
- [Idealista](https://www.idealista.com/en/venta-viviendas/valencia-valencia/) - Most popular
- [Fotocasa](https://www.fotocasa.es/en/buy/homes/valencia-capital/all-zones/l) - Good selection
- [Pisos.com](https://www.pisos.com/comprar/pisos-valencia_capital/) - Alternative

**Filters to Set:**
- Location: Valencia (specific neighborhoods)
- Price: €200,000 - €320,000
- Bedrooms: 2+ (adjust as needed)
- Features: Elevator (recommended), Parking (if needed)

## Current Valencia Property Market (2024-2025)

**Average Prices by Neighborhood (€/m²):**
- Ruzafa: €3,000-3,800
- Benimaclet: €2,200-2,800
- El Carmen: €3,500-4,500
- Campanar: €2,400-3,000
- Cabanyal: €2,000-2,800
- Patraix: €1,800-2,400

**Typical Mortgage Rates:**
- Fixed 25 years: 3.5-4.5%
- Variable: Euribor + 0.8-1.5%
- Maximum LTV: 80% (foreigners often 70%)

## Important Documents Needed

**Before You Can Buy:**
- [ ] **NIE** (Foreign Identity Number) - Apply 4-6 weeks before
- [ ] **Spanish Bank Account** - Can open remotely
- [ ] **Proof of Income** - Last 3-6 months
- [ ] **Tax Returns** - Last 2 years
- [ ] **Passport** - Valid copy

**For the Property:**
- [ ] **Nota Simple** - Property registry extract
- [ ] **Certificado de Cargas** - No debts certificate
- [ ] **Cédula de Habitabilidad** - Habitability certificate
- [ ] **IBI Receipt** - Last property tax payment
- [ ] **Community Fees Receipt** - Up to date payments

## Backup Your Data

**Recommended:** Backup your database weekly

```bash
# Manual backup
cp data/properties.db data/backup_$(date +%Y%m%d).db

# View backups
ls -lh data/backup_*.db
```

## Troubleshooting

**"Database not found" error:**
```bash
python backend/database/db_init.py
```

**"Port 5000 in use" error:**
Edit `app.py`, change last line to:
```python
app.run(debug=True, host='0.0.0.0', port=5001)
```

**Can't access from mobile:**
- Ensure phone and computer on same WiFi
- Find your IP: `ifconfig` (Mac/Linux) or `ipconfig` (Windows)
- Access: `http://[your-ip]:5000`

## Next Steps

1. **Week 1-2**: Add 10-15 properties you like from Idealista
2. **Week 3-4**: Run cost calculations on all properties
3. **Week 5+**: Schedule viewings for top 5 properties
4. **Ongoing**: Keep adding new listings as they appear

## Tips for Success

✅ **Add properties immediately when you see them** - Good ones disappear fast
✅ **Be honest in your notes** - Future you will thank you
✅ **Calculate total cost, not just price** - A cheap property with high fees isn't a bargain
✅ **Visit neighborhoods at different times** - Weekend nights vs. weekday mornings
✅ **Take photos during viewings** - The app will support photo storage later
✅ **Track everything** - Even properties you reject help refine your search

## Support

Need help? Check:
1. **README.md** - Full documentation
2. **Database Schema** - `backend/database/schema.sql`
3. **Spanish Terms** - In the database glossary table

---

**Happy house hunting in Valencia! 🍊**

*Remember: You have 12-18 months. Don't rush, use this system to make a data-driven decision on your €200,000-320,000 investment!*
