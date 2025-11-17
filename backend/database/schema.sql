-- Valencia Property Purchase Assistant Database Schema

-- Main properties table
CREATE TABLE IF NOT EXISTS properties (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    -- Source & Status
    source VARCHAR(50), -- 'idealista', 'fotocasa', 'pisos.com', 'agent', 'other'
    source_url TEXT,
    reference_code VARCHAR(100), -- Property reference from website
    status VARCHAR(20) DEFAULT 'interested', -- interested, visited, offer_made, rejected, purchased

    -- Basic Info
    title TEXT,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL,
    price_per_sqm DECIMAL(8, 2),

    -- Location
    address TEXT,
    neighborhood VARCHAR(100),
    district VARCHAR(100),
    postal_code VARCHAR(10),
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    floor_number INTEGER, -- Floor number (0 = ground, -1 = basement)

    -- Property Details
    property_type VARCHAR(50) DEFAULT 'apartment', -- apartment, penthouse, duplex, studio
    total_sqm DECIMAL(8, 2),
    useful_sqm DECIMAL(8, 2), -- Spanish "superficie útil"
    bedrooms INTEGER,
    bathrooms DECIMAL(3, 1), -- Can be 1.5, 2.5, etc

    -- Features (Boolean)
    has_elevator BOOLEAN DEFAULT 0,
    has_parking BOOLEAN DEFAULT 0,
    has_storage_room BOOLEAN DEFAULT 0, -- trastero
    has_terrace BOOLEAN DEFAULT 0,
    has_balcony BOOLEAN DEFAULT 0,
    has_ac BOOLEAN DEFAULT 0,
    has_heating BOOLEAN DEFAULT 0,
    is_exterior BOOLEAN DEFAULT 1, -- exterior vs interior facing
    is_furnished BOOLEAN DEFAULT 0,
    allows_pets BOOLEAN DEFAULT 1,

    -- Building Info
    building_year INTEGER,
    building_condition VARCHAR(50), -- 'new', 'good', 'needs_renovation', 'to_renovate'
    energy_rating VARCHAR(1), -- A, B, C, D, E, F, G

    -- Costs
    community_fees DECIMAL(8, 2), -- Monthly
    ibi_annual DECIMAL(8, 2), -- Annual property tax (Impuesto sobre Bienes Inmuebles)
    estimated_utilities DECIMAL(8, 2), -- Monthly estimate

    -- Scoring & Notes
    personal_score INTEGER, -- 0-100 manual score
    calculated_score DECIMAL(5, 2), -- Auto-calculated based on criteria
    pros TEXT, -- Newline-separated list
    cons TEXT, -- Newline-separated list
    private_notes TEXT,

    -- Photos & Documents
    photo_urls TEXT, -- JSON array of photo URLs
    document_urls TEXT, -- JSON array for nota simple, certificados, etc.

    -- Agent Info
    agent_name VARCHAR(200),
    agent_phone VARCHAR(50),
    agent_email VARCHAR(200),
    agency_name VARCHAR(200)
);

-- Viewings table
CREATE TABLE IF NOT EXISTS viewings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    property_id INTEGER NOT NULL,
    viewing_date TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    duration_minutes INTEGER,
    attendees TEXT, -- Who came with you

    -- Detailed impressions
    first_impression TEXT,
    neighborhood_impression TEXT,
    building_impression TEXT,
    interior_condition TEXT,
    noise_level VARCHAR(20), -- 'quiet', 'moderate', 'noisy'
    natural_light VARCHAR(20), -- 'excellent', 'good', 'poor'

    -- Practical checks
    water_pressure_ok BOOLEAN,
    windows_condition VARCHAR(20),
    walls_condition VARCHAR(20),
    floor_condition VARCHAR(20),

    -- Concerns & Questions
    concerns TEXT,
    questions_for_agent TEXT,
    things_to_verify TEXT,

    -- Overall
    would_make_offer BOOLEAN,
    max_willing_to_pay DECIMAL(10, 2),
    notes TEXT,

    FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE
);

-- Neighborhood information
CREATE TABLE IF NOT EXISTS neighborhoods (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name VARCHAR(100) UNIQUE NOT NULL,
    district VARCHAR(100),

    -- Location convenience
    metro_access TEXT, -- List of nearby metro stations
    avg_commute_minutes INTEGER, -- To your work/preferred location

    -- Characteristics
    atmosphere VARCHAR(50), -- 'residential', 'lively', 'tourist', 'mixed'
    noise_level VARCHAR(20), -- 'quiet', 'moderate', 'noisy'
    safety_rating INTEGER, -- 1-5
    expat_friendly BOOLEAN,
    spanish_speaking_needed BOOLEAN,

    -- Amenities nearby
    has_supermarkets BOOLEAN,
    has_parks BOOLEAN,
    has_health_center BOOLEAN,
    has_restaurants BOOLEAN,
    has_gyms BOOLEAN,

    -- Market data
    avg_price_per_sqm DECIMAL(8, 2),
    price_trend VARCHAR(20), -- 'rising', 'stable', 'falling'

    -- Personal notes
    personal_rating INTEGER, -- 1-5
    notes TEXT
);

-- Financial scenarios
CREATE TABLE IF NOT EXISTS financial_scenarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    property_id INTEGER NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    scenario_name VARCHAR(200),

    -- Purchase costs
    purchase_price DECIMAL(10, 2) NOT NULL,
    itp_tax DECIMAL(10, 2), -- 10% in Valencia
    notary_fee DECIMAL(8, 2),
    registry_fee DECIMAL(8, 2),
    gestoria_fee DECIMAL(8, 2),
    other_fees DECIMAL(8, 2),
    total_purchase_cost DECIMAL(10, 2),

    -- Mortgage details
    mortgage_amount DECIMAL(10, 2),
    mortgage_percentage DECIMAL(5, 2), -- e.g., 80.00 for 80%
    interest_rate DECIMAL(5, 3), -- e.g., 3.500 for 3.5%
    term_years INTEGER,
    monthly_payment DECIMAL(8, 2),

    -- Cash needed
    downpayment DECIMAL(10, 2),
    total_cash_needed DECIMAL(10, 2), -- Downpayment + fees

    -- Monthly costs
    monthly_community DECIMAL(8, 2),
    monthly_ibi DECIMAL(8, 2), -- IBI / 12
    monthly_utilities DECIMAL(8, 2),
    monthly_insurance DECIMAL(8, 2),
    total_monthly_cost DECIMAL(8, 2),

    notes TEXT,

    FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE
);

-- Documents & Timeline tracking
CREATE TABLE IF NOT EXISTS documents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    document_type VARCHAR(100) NOT NULL, -- 'NIE', 'bank_account', 'employment_contract', etc.
    document_name VARCHAR(200) NOT NULL,
    status VARCHAR(50) DEFAULT 'needed', -- needed, in_progress, obtained, expires_soon
    required_by DATE,
    obtained_date DATE,
    expiry_date DATE,
    file_path TEXT,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Timeline milestones
CREATE TABLE IF NOT EXISTS milestones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    milestone_name VARCHAR(200) NOT NULL,
    milestone_type VARCHAR(50), -- 'document', 'research', 'financial', 'legal', 'purchase'
    target_date DATE,
    completed_date DATE,
    status VARCHAR(50) DEFAULT 'pending', -- pending, in_progress, completed, blocked
    priority VARCHAR(20) DEFAULT 'medium', -- low, medium, high, critical
    description TEXT,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Spanish terms glossary
CREATE TABLE IF NOT EXISTS glossary (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    spanish_term VARCHAR(200) NOT NULL UNIQUE,
    english_translation VARCHAR(200) NOT NULL,
    category VARCHAR(100), -- 'legal', 'property_features', 'financial', 'administrative'
    definition TEXT,
    example_usage TEXT
);

-- User preferences for scoring algorithm
CREATE TABLE IF NOT EXISTS scoring_preferences (
    id INTEGER PRIMARY KEY,

    -- Weights (should sum to 100)
    weight_location INTEGER DEFAULT 25,
    weight_price INTEGER DEFAULT 20,
    weight_condition INTEGER DEFAULT 15,
    weight_features INTEGER DEFAULT 15,
    weight_building INTEGER DEFAULT 10,
    weight_costs INTEGER DEFAULT 15,

    -- Ideal criteria
    ideal_neighborhoods TEXT, -- JSON array
    max_budget DECIMAL(10, 2),
    min_sqm DECIMAL(8, 2),
    min_bedrooms INTEGER,
    min_bathrooms DECIMAL(3, 1),

    -- Must-haves
    requires_elevator BOOLEAN DEFAULT 0,
    requires_parking BOOLEAN DEFAULT 0,
    requires_ac BOOLEAN DEFAULT 0,
    requires_exterior BOOLEAN DEFAULT 1,

    -- Deal-breakers
    max_building_age INTEGER,
    min_floor INTEGER, -- Don't show ground floor if set to 1

    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert default scoring preferences
INSERT OR IGNORE INTO scoring_preferences (id) VALUES (1);

-- Insert some common Spanish terms
INSERT OR IGNORE INTO glossary (spanish_term, english_translation, category, definition) VALUES
('NIE', 'Foreign Identity Number', 'administrative', 'Número de Identificación de Extranjero - required for all legal transactions in Spain'),
('ITP', 'Property Transfer Tax', 'financial', 'Impuesto de Transmisiones Patrimoniales - 10% in Valencia for second-hand properties'),
('IBI', 'Property Tax', 'financial', 'Impuesto sobre Bienes Inmuebles - annual property tax paid to municipality'),
('Nota Simple', 'Property Registry Extract', 'legal', 'Official document showing property ownership, charges, and legal status'),
('Certificado de Cargas', 'Certificate of Encumbrances', 'legal', 'Document showing any debts or charges on the property'),
('Gestoría', 'Administrative Agency', 'administrative', 'Company that handles bureaucratic procedures'),
('Trastero', 'Storage Room', 'property_features', 'Small storage space, usually in basement'),
('Comunidad', 'Community Fees', 'financial', 'Monthly fees for building maintenance and common areas'),
('Superficie Útil', 'Usable Area', 'property_features', 'Actual usable floor space (excluding walls)'),
('Cédula de Habitabilidad', 'Certificate of Habitability', 'legal', 'Document certifying the property is fit for residential use');

-- Indexes for better performance
CREATE INDEX IF NOT EXISTS idx_properties_status ON properties(status);
CREATE INDEX IF NOT EXISTS idx_properties_neighborhood ON properties(neighborhood);
CREATE INDEX IF NOT EXISTS idx_properties_price ON properties(price);
CREATE INDEX IF NOT EXISTS idx_viewings_property ON viewings(property_id);
CREATE INDEX IF NOT EXISTS idx_viewings_date ON viewings(viewing_date);
CREATE INDEX IF NOT EXISTS idx_financial_property ON financial_scenarios(property_id);
