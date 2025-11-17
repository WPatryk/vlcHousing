# Property Scraper / Import Tool Guide

Automatically import property listings from Idealista and other Spanish property websites with one click!

## How It Works

Instead of fighting anti-scraping systems, this tool uses a **browser-based approach**:

1. You browse property sites normally (as a human user)
2. When you find a property you like, click the bookmarklet
3. JavaScript extracts data from the page you're viewing
4. Data is sent to your local Flask app via API
5. Property is instantly added to your database

**Benefits:**
- ✅ No anti-scraping issues (you're browsing normally)
- ✅ Works on any property site (Idealista, Fotocasa, etc.)
- ✅ Legal and ethical (user's own browsing)
- ✅ Free (no proxy services needed)
- ✅ Fast (one click vs. 5+ minutes of manual entry)

## Installation

### Step 1: Make Sure Your App Is Running

```bash
# Start the Flask app
python app.py

# Or use the startup script
./start.sh
```

The app must be running at `http://localhost:5000` for the bookmarklet to work.

### Step 2: Install the Bookmarklet

1. **In your app**, go to: **🚀 Import Tool** (in the navigation menu)

2. **Drag the "Import Property" button** to your browser's bookmarks bar

   **Chrome/Edge/Brave:**
   - Show bookmarks bar: `Ctrl+Shift+B` (Windows) or `⌘+Shift+B` (Mac)
   - Drag button to bookmarks bar

   **Firefox:**
   - Show bookmarks toolbar: `Ctrl+Shift+B` (Windows) or `⌘+Shift+B` (Mac)
   - Drag button to bookmarks toolbar

   **Safari:**
   - Show favorites bar: View → Show Favorites Bar
   - Drag button to favorites bar

3. **Done!** You should now see "🏠 Import Property" in your bookmarks

## Usage

### Importing from Idealista

1. Go to [Idealista Valencia](https://www.idealista.com/en/venta-viviendas/valencia-valencia/)

2. Browse properties and open a property detail page

3. **Click your "🏠 Import Property" bookmark**

4. Wait 2-3 seconds while data is extracted

5. You'll see a success message with a link to view the property in your app

6. **That's it!** The property is now in your database with all details filled in.

### What Data Gets Imported?

The bookmarklet automatically extracts:

**Basic Information:**
- Title
- Price
- Reference code
- Source URL

**Location:**
- Address
- Neighborhood
- District
- Floor number

**Property Details:**
- Size (total m²)
- Bedrooms
- Bathrooms
- Property type

**Features:**
- Elevator (ascensor)
- Parking / Garage
- Storage room (trastero)
- Terrace
- Balcony
- Air conditioning
- Heating
- Exterior/Interior facing

**Building Info:**
- Building year
- Condition
- Energy rating

**Other:**
- Description (saved as private notes)
- Community fees (if visible)
- Agent contact information

### After Import

Once imported, you can:
- View the property details
- Edit any fields that need adjustment
- Calculate purchase costs
- Compare with other properties
- Add viewing notes
- Update status as you progress

## Example Workflow

### Old Way (Manual Entry):
1. Find property on Idealista
2. Open app in another tab
3. Click "Add Property"
4. Copy/paste title → price → size → bedrooms → bathrooms → floor → neighborhood → address...
5. Check boxes for features one by one
6. Copy agent contact info
7. Save

**Time: 5-8 minutes per property**

### New Way (With Bookmarklet):
1. Find property on Idealista
2. Click bookmark
3. Done!

**Time: 3 seconds per property**

## Supported Websites

| Website | Status | Notes |
|---------|--------|-------|
| **Idealista.com** | ✅ Fully Supported | All fields extracted |
| Fotocasa.es | 🔨 Coming Soon | Planned for next version |
| Pisos.com | 🔨 Coming Soon | Planned for next version |

### Why Only Idealista for Now?

Idealista is Spain's #1 property website with:
- Most comprehensive listings
- Best data quality
- Most users
- Standard HTML structure

Once you're comfortable with Idealista import, we can add Fotocasa and Pisos.com extractors.

## Troubleshooting

### "Nothing happens when I click the bookmark"

**Solution:** Make sure:
- Your Flask app is running (`python app.py`)
- You can access `http://localhost:5000` in your browser
- You're on a property detail page (not search results)

**Test:** Open `http://localhost:5000` - you should see your dashboard.

### "This extractor works on Idealista.com property pages only"

**Solution:** You need to be on a specific property detail page.

**Wrong:** `idealista.com/venta-viviendas/valencia-valencia/` (search results)
**Correct:** `idealista.com/inmueble/123456789/` (specific property)

The URL should contain `/inmueble/` for the extractor to work.

### "Error connecting to Valencia Property Assistant"

**Solution:**
- Start your Flask app: `python app.py`
- Make sure it's running on port 5000
- Check for error messages in the terminal

### "Some fields are missing or incorrect"

**Reason:** Idealista's HTML structure varies by property type and listing.

**Solution:**
- The bookmarklet extracts what it can find
- After import, click on the property to review
- Edit any missing or incorrect fields manually
- Most critical fields (price, size, bedrooms) are usually accurate

### Bookmarklet works on desktop but not mobile

**Expected:** Bookmarklets have limited support on mobile browsers.

**Solution:** Use desktop for importing, or add properties manually on mobile.

## Technical Details

### How the Bookmarklet Works

1. **JavaScript Execution**: When clicked, the bookmarklet runs JavaScript in your browser

2. **Data Extraction**: The script reads the HTML of the current page and extracts property data using CSS selectors

3. **API Call**: Extracted data is sent as JSON to `http://localhost:5000/api/import-property`

4. **Database Insert**: Flask receives the data and inserts it into your SQLite database

5. **Feedback**: Success message appears on the page with a link to view the imported property

### Security & Privacy

**100% Local:**
- All data stays on your machine
- No external services involved
- No data sent to third parties

**How It Works:**
- Bookmarklet runs in your browser (client-side)
- Sends data to YOUR Flask app on localhost
- Flask saves to YOUR local SQLite database

**Safe:**
- No passwords or sensitive data extracted
- Only publicly visible property information
- You control what gets imported

### Code Structure

```
backend/data_collector/
├── __init__.py
└── extractors.py              # JavaScript extraction code

app.py
└── /api/import-property       # API endpoint to receive data

templates/
└── bookmarklet.html           # Installation page
```

### Customizing the Extractor

If you want to extract additional fields or adjust selectors:

1. Edit `backend/data_collector/extractors.py`

2. Update the `get_idealista_extractor()` function

3. Restart Flask app

4. Reinstall bookmarklet (drag button again)

**Example:** Add extraction for IBI (property tax):

```javascript
// In extractors.py, inside get_idealista_extractor()
const ibiEl = document.querySelector('.some-ibi-selector');
if (ibiEl) {
    const match = ibiEl.textContent.match(/(\d+)\s*€/);
    if (match) data.ibi_annual = parseInt(match[1]);
}
```

## Advanced Usage

### Import Multiple Properties Quickly

**Workflow for batch importing:**

1. Open Idealista search results in Valencia
2. Open 10-20 interesting properties in new tabs
3. Go through each tab clicking the bookmarklet
4. In ~30 seconds you've imported 10+ properties
5. Review and compare them all in your dashboard

**Pro tip:** Use keyboard shortcuts:
- `Ctrl+Click` (Windows) or `⌘+Click` (Mac) to open in new tab
- `Ctrl+Tab` to switch between tabs
- Click bookmarklet, switch tab, repeat

### Combining with Manual Entry

**Best practice:**
1. Use bookmarklet for quick import (gets 80-90% of data)
2. Review imported property
3. Add missing details manually:
   - Pros/cons
   - Your personal rating
   - Notes from viewing
   - Questions for agent

### Tracking Price Changes

**Workflow:**
1. Import property today
2. Come back next week
3. Visit same property page
4. Click bookmarklet again
5. You'll see duplicate detection (coming soon!)
6. Or manually check if price changed

## Future Enhancements

Planned features:
- [ ] Duplicate detection (warn if property already imported)
- [ ] Price history tracking (detect price changes)
- [ ] Fotocasa extractor
- [ ] Pisos.com extractor
- [ ] Bulk import from search results
- [ ] Photo import and storage
- [ ] Browser extension (better than bookmarklet)

## FAQ

**Q: Is this legal?**
A: Yes! You're browsing properties normally as a user. The bookmarklet just automates copying data that's already visible to you.

**Q: Will I get blocked?**
A: No! You're not scraping the website. You're browsing normally and using a bookmarklet to copy data. From Idealista's perspective, you're just a regular user.

**Q: Does this work on mobile?**
A: Not reliably. Bookmarklets have limited mobile browser support. Use desktop for importing.

**Q: Can I import properties I've already viewed?**
A: Yes! Just revisit the property page and click the bookmarklet.

**Q: What if the bookmarklet misses some data?**
A: Click on the imported property and edit it manually. Critical fields (price, size, bedrooms) are usually accurate. Minor fields may need adjustment.

**Q: Can I use this with other property sites?**
A: Currently only Idealista is supported. Fotocasa and Pisos.com extractors are planned.

**Q: Do I need to keep my app running?**
A: Yes, the bookmarklet sends data to `http://localhost:5000`. Your Flask app must be running for imports to work.

**Q: Can I share this with friends also buying in Valencia?**
A: Yes! They just need to:
   1. Clone the repository
   2. Set up their own instance
   3. Install the bookmarklet

Each person has their own local database and imported properties.

## Tips for Success

✅ **Import early, import often**
   - Don't wait - good properties disappear fast
   - Import anything remotely interesting
   - You can always mark as "rejected" later

✅ **Review after import**
   - Check price, size, bedrooms are correct
   - Verify neighborhood
   - Add your own notes and impressions

✅ **Use for comparison**
   - Import 10-20 properties
   - Use comparison tool to find best values
   - Identify price patterns by neighborhood

✅ **Update status as you go**
   - Imported → "interested"
   - After viewing → "visited"
   - If you like it → "offer_made"
   - If not → "rejected"

✅ **Keep your app running**
   - Run `./start.sh` when you start your property search session
   - Keep it running while browsing Idealista
   - Stop when done: `Ctrl+C`

---

**Ready to start importing?**

1. Start your app: `./start.sh`
2. Install bookmarklet: Go to **🚀 Import Tool**
3. Browse Idealista: [Valencia Properties](https://www.idealista.com/en/venta-viviendas/valencia-valencia/)
4. Click bookmark on properties you like

**Transform 5 minutes of data entry into 3 seconds!** 🚀
