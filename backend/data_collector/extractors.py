"""
Property Data Extractors - JavaScript code for browser bookmarklet

These extractors run in the browser and extract property data from
the current page, then send it to the Flask app.
"""


def get_idealista_extractor():
    """
    JavaScript code to extract property data from Idealista.com
    This runs in the browser on an Idealista property page
    """
    return """
(function() {
    'use strict';

    console.log('Valencia Property Assistant - Idealista Extractor');

    // Check if we're on an Idealista property page
    if (!window.location.hostname.includes('idealista.com')) {
        alert('This extractor works on Idealista.com property pages only!');
        return;
    }

    // Check if we're on a property detail page (not search results)
    if (!window.location.pathname.includes('/inmueble/')) {
        alert('Please open a specific property page first!');
        return;
    }

    // Extract data from the page
    const data = {
        source: 'idealista',
        source_url: window.location.href,
        title: '',
        price: 0,
        reference_code: '',
        address: '',
        neighborhood: '',
        district: '',
        postal_code: '',
        floor_number: null,
        total_sqm: 0,
        useful_sqm: 0,
        bedrooms: 0,
        bathrooms: 0,
        property_type: 'apartment',
        has_elevator: false,
        has_parking: false,
        has_storage_room: false,
        has_terrace: false,
        has_balcony: false,
        has_ac: false,
        has_heating: false,
        is_exterior: true,
        building_year: null,
        building_condition: '',
        energy_rating: '',
        community_fees: 0,
        description: '',
        agent_name: '',
        agent_phone: '',
    };

    try {
        // Title
        const titleEl = document.querySelector('.main-info__title-main');
        if (titleEl) data.title = titleEl.textContent.trim();

        // Price
        const priceEl = document.querySelector('.info-data-price span');
        if (priceEl) {
            const priceText = priceEl.textContent.replace(/[^0-9]/g, '');
            data.price = parseInt(priceText) || 0;
        }

        // Reference code
        const refEl = document.querySelector('.txt-ref');
        if (refEl) {
            data.reference_code = refEl.textContent.replace('Ref.', '').trim();
        }

        // Address and location
        const addressEl = document.querySelector('.main-info__title-minor');
        if (addressEl) {
            const addressText = addressEl.textContent.trim();
            data.address = addressText;

            // Try to parse neighborhood from address
            const parts = addressText.split(',');
            if (parts.length > 1) {
                data.neighborhood = parts[0].trim();
                data.district = parts[1] ? parts[1].trim() : '';
            }
        }

        // Property details from the details list
        const details = document.querySelectorAll('.details-property_features li');
        details.forEach(detail => {
            const text = detail.textContent.toLowerCase();

            // Size
            if (text.includes('m²') || text.includes('m2')) {
                const sqm = parseInt(text.replace(/[^0-9]/g, ''));
                if (!data.total_sqm) data.total_sqm = sqm;
            }

            // Bedrooms
            if (text.includes('habitación') || text.includes('dormitorio')) {
                const beds = parseInt(text.replace(/[^0-9]/g, ''));
                if (beds) data.bedrooms = beds;
            }

            // Bathrooms
            if (text.includes('baño')) {
                const baths = parseInt(text.replace(/[^0-9]/g, ''));
                if (baths) data.bathrooms = baths;
            }

            // Floor
            if (text.includes('planta') && !text.includes('baja')) {
                const floor = parseInt(text.replace(/[^0-9]/g, ''));
                if (!isNaN(floor)) data.floor_number = floor;
            } else if (text.includes('planta baja') || text.includes('bajo')) {
                data.floor_number = 0;
            }

            // Features
            if (text.includes('ascensor')) data.has_elevator = true;
            if (text.includes('parking') || text.includes('garaje') || text.includes('plaza de garaje')) data.has_parking = true;
            if (text.includes('trastero')) data.has_storage_room = true;
            if (text.includes('terraza')) data.has_terrace = true;
            if (text.includes('balcón')) data.has_balcony = true;
            if (text.includes('aire acondicionado') || text.includes('a/a')) data.has_ac = true;
            if (text.includes('calefacción')) data.has_heating = true;
            if (text.includes('exterior')) data.is_exterior = true;
            if (text.includes('interior')) data.is_exterior = false;
        });

        // More features from the characteristics section
        const features = document.querySelectorAll('.details-property_features .details-property_feature');
        features.forEach(feature => {
            const text = feature.textContent.toLowerCase();
            if (text.includes('ascensor')) data.has_elevator = true;
            if (text.includes('parking') || text.includes('garaje')) data.has_parking = true;
            if (text.includes('trastero')) data.has_storage_room = true;
            if (text.includes('terraza')) data.has_terrace = true;
            if (text.includes('balcón')) data.has_balcony = true;
            if (text.includes('aire acondicionado')) data.has_ac = true;
            if (text.includes('calefacción')) data.has_heating = true;
        });

        // Energy rating
        const energyEl = document.querySelector('.details-property_certification');
        if (energyEl) {
            const rating = energyEl.textContent.trim().charAt(0).toUpperCase();
            if (['A','B','C','D','E','F','G'].includes(rating)) {
                data.energy_rating = rating;
            }
        }

        // Description
        const descEl = document.querySelector('.comment');
        if (descEl) {
            data.description = descEl.textContent.trim();
        }

        // Community fees (if visible)
        const communityEl = document.querySelector('.details-property_features');
        if (communityEl && communityEl.textContent.includes('Gastos de comunidad')) {
            const match = communityEl.textContent.match(/(\d+)\s*€/);
            if (match) data.community_fees = parseInt(match[1]);
        }

        console.log('Extracted data:', data);

        // Send to Flask app
        const serverUrl = 'http://localhost:5000';

        // Show loading indicator
        const loadingDiv = document.createElement('div');
        loadingDiv.id = 'vlc-extractor-loading';
        loadingDiv.innerHTML = `
            <div style="position: fixed; top: 20px; right: 20px; background: #667eea; color: white;
                        padding: 20px; border-radius: 8px; box-shadow: 0 4px 8px rgba(0,0,0,0.2);
                        z-index: 999999; font-family: Arial;">
                <strong>🏠 Extracting property data...</strong>
            </div>
        `;
        document.body.appendChild(loadingDiv);

        // Send to server
        fetch(serverUrl + '/api/import-property', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data)
        })
        .then(response => response.json())
        .then(result => {
            document.getElementById('vlc-extractor-loading').remove();

            if (result.success) {
                // Show success message with link to property
                const successDiv = document.createElement('div');
                successDiv.innerHTML = `
                    <div style="position: fixed; top: 20px; right: 20px; background: #28a745; color: white;
                                padding: 20px; border-radius: 8px; box-shadow: 0 4px 8px rgba(0,0,0,0.2);
                                z-index: 999999; font-family: Arial; max-width: 300px;">
                        <strong>✅ Property imported!</strong><br>
                        <small>${data.title}</small><br><br>
                        <a href="${serverUrl}/property/${result.property_id}"
                           style="color: white; text-decoration: underline;"
                           target="_blank">View in App →</a>
                        <button onclick="this.parentElement.parentElement.remove()"
                                style="display: block; margin-top: 10px; padding: 5px 10px;
                                       background: white; color: #28a745; border: none;
                                       border-radius: 4px; cursor: pointer;">Close</button>
                    </div>
                `;
                document.body.appendChild(successDiv);

                // Auto-close after 10 seconds
                setTimeout(() => {
                    const el = document.querySelector('div[style*="position: fixed"]');
                    if (el) el.remove();
                }, 10000);
            } else {
                alert('Error importing property: ' + result.error);
            }
        })
        .catch(error => {
            document.getElementById('vlc-extractor-loading').remove();
            alert('Error connecting to Valencia Property Assistant.\\n\\nMake sure the app is running at ' + serverUrl);
            console.error('Error:', error);
        });

    } catch (error) {
        console.error('Extraction error:', error);
        alert('Error extracting property data. Please try again or add manually.');
    }
})();
""".strip()


def get_fotocasa_extractor():
    """
    JavaScript code to extract property data from Fotocasa.es
    """
    return """
(function() {
    'use strict';

    console.log('Valencia Property Assistant - Fotocasa Extractor');

    // Check if we're on Fotocasa
    if (!window.location.hostname.includes('fotocasa.es')) {
        alert('This extractor works on Fotocasa.es property pages only!');
        return;
    }

    const data = {
        source: 'fotocasa',
        source_url: window.location.href,
        title: '',
        price: 0,
        total_sqm: 0,
        bedrooms: 0,
        bathrooms: 0,
        // ... similar structure to Idealista
    };

    // Extract data (Fotocasa has different HTML structure)
    // TODO: Implement Fotocasa-specific extraction

    alert('Fotocasa extractor coming soon! Use Idealista extractor for now.');
})();
""".strip()


def get_bookmarklet_code():
    """
    Generate the unified bookmarklet that detects the site and uses appropriate extractor
    """
    idealista = get_idealista_extractor()

    # Minify by removing comments and extra whitespace
    # For now, return full version for readability
    return idealista


if __name__ == '__main__':
    # Generate bookmarklet
    code = get_bookmarklet_code()

    # Create bookmarklet version (javascript: protocol)
    bookmarklet = f"javascript:{code}"

    print("Bookmarklet code generated!")
    print(f"Length: {len(bookmarklet)} characters")
    print("\nTo use: Copy the bookmarklet code and save as a browser bookmark")
