-- Valencia Property & Rental Assistant Database Schema

-- Main properties table (supports both Rent and Purchase)
CREATE TABLE IF NOT EXISTS properties (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    -- Listing Type & Source
    listing_type VARCHAR(20) DEFAULT 'rent', -- 'rent' or 'sale'
    source VARCHAR(50), -- 'idealista', 'fotocasa', 'pisos.com', 'spotahome', 'habitaclia', 'agent', 'other'
    source_url TEXT,
    reference_code VARCHAR(100),
    status VARCHAR(20) DEFAULT 'interested', -- interested, contacted, visited, applied, accepted, rejected, purchased, rented

    -- Basic Info
    title TEXT,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL, -- Monthly rent for 'rent', purchase price for 'sale'
    price_per_sqm DECIMAL(8, 2),

    -- Rental Specific Fields
    deposit_months DECIMAL(3, 1) DEFAULT 1.0, -- Legal Fianza (1 month for habitual, 2 for temporal)
    additional_guarantee_months DECIMAL(3, 1) DEFAULT 0.0, -- Max 2 months by law for habitual
    agency_fee DECIMAL(8, 2) DEFAULT 0.0, -- Tenant agency fee (0 for habitual by Law 12/2023)
    contract_type VARCHAR(50) DEFAULT 'habitual', -- 'habitual' (long-term), 'temporal' (seasonal), 'room'
    min_stay_months INTEGER DEFAULT 12,
    available_from DATE,
    utilities_included BOOLEAN DEFAULT 0,
    community_included BOOLEAN DEFAULT 1,
    internet_included BOOLEAN DEFAULT 0,
    requires_contract_indefinido BOOLEAN DEFAULT 1,
    requires_nominas_count INTEGER DEFAULT 3,
    requires_guarantor BOOLEAN DEFAULT 0,

    -- Location
    address TEXT,
    neighborhood VARCHAR(100),
    district VARCHAR(100),
    postal_code VARCHAR(10),
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    floor_number INTEGER, -- Floor number (0 = ground, -1 = basement)

    -- Property Details
    property_type VARCHAR(50) DEFAULT 'apartment', -- apartment, penthouse, duplex, studio, room
    total_sqm DECIMAL(8, 2),
    useful_sqm DECIMAL(8, 2), -- Spanish "superficie útil"
    bedrooms INTEGER,
    bathrooms DECIMAL(3, 1),

    -- Features (Boolean)
    has_elevator BOOLEAN DEFAULT 0,
    has_parking BOOLEAN DEFAULT 0,
    has_storage_room BOOLEAN DEFAULT 0, -- trastero
    has_terrace BOOLEAN DEFAULT 0,
    has_balcony BOOLEAN DEFAULT 0,
    has_ac BOOLEAN DEFAULT 0,
    has_heating BOOLEAN DEFAULT 0,
    is_exterior BOOLEAN DEFAULT 1, -- exterior vs interior facing
    is_furnished BOOLEAN DEFAULT 1,
    allows_pets BOOLEAN DEFAULT 0,

    -- Building Info
    building_year INTEGER,
    building_condition VARCHAR(50), -- 'new', 'good', 'needs_renovation', 'to_renovate'
    energy_rating VARCHAR(1), -- A, B, C, D, E, F, G

    -- Costs
    community_fees DECIMAL(8, 2), -- Monthly
    ibi_annual DECIMAL(8, 2), -- Annual property tax (for buyers)
    estimated_utilities DECIMAL(8, 2), -- Monthly estimate

    -- Scoring & Notes
    personal_score INTEGER, -- 0-100 manual score
    calculated_score DECIMAL(5, 2), -- Auto-calculated based on criteria
    pros TEXT, -- Newline-separated list
    cons TEXT, -- Newline-separated list
    private_notes TEXT,

    -- Photos & Documents
    photo_urls TEXT, -- JSON array of photo URLs
    document_urls TEXT, -- JSON array

    -- Contact Info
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
    attendees TEXT,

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
    metro_access TEXT,
    avg_commute_minutes INTEGER,

    -- Characteristics
    atmosphere VARCHAR(50),
    noise_level VARCHAR(20),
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
    avg_rent_per_sqm DECIMAL(6, 2),
    price_trend VARCHAR(20),

    -- Personal notes
    personal_rating INTEGER,
    notes TEXT
);

-- Financial scenarios (Purchase & Rental)
CREATE TABLE IF NOT EXISTS financial_scenarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    property_id INTEGER NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    scenario_name VARCHAR(200),
    scenario_type VARCHAR(20) DEFAULT 'purchase', -- 'purchase' or 'rental'

    -- Purchase costs
    purchase_price DECIMAL(10, 2),
    itp_tax DECIMAL(10, 2),
    notary_fee DECIMAL(8, 2),
    registry_fee DECIMAL(8, 2),
    gestoria_fee DECIMAL(8, 2),
    other_fees DECIMAL(8, 2),
    total_purchase_cost DECIMAL(10, 2),

    -- Mortgage details
    mortgage_amount DECIMAL(10, 2),
    mortgage_percentage DECIMAL(5, 2),
    interest_rate DECIMAL(5, 3),
    term_years INTEGER,
    monthly_payment DECIMAL(8, 2),

    -- Cash needed (Purchase or Rental Move-in)
    downpayment DECIMAL(10, 2),
    total_cash_needed DECIMAL(10, 2),

    -- Rental specific scenario fields
    monthly_rent DECIMAL(8, 2),
    deposit_amount DECIMAL(8, 2),
    guarantee_amount DECIMAL(8, 2),
    agency_fee DECIMAL(8, 2),
    net_salary_tested DECIMAL(10, 2),
    rent_to_income_ratio DECIMAL(5, 2),

    -- Monthly living costs
    monthly_community DECIMAL(8, 2),
    monthly_ibi DECIMAL(8, 2),
    monthly_utilities DECIMAL(8, 2),
    monthly_insurance DECIMAL(8, 2),
    total_monthly_cost DECIMAL(8, 2),

    notes TEXT,

    FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE
);

-- Documents & Timeline tracking (NIE, Nóminas, Contrato, etc.)
CREATE TABLE IF NOT EXISTS documents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    document_type VARCHAR(100) NOT NULL, -- 'NIE', 'bank_account', 'nominas', 'employment_contract', etc.
    document_name VARCHAR(200) NOT NULL,
    category VARCHAR(50) DEFAULT 'tenant_prep', -- 'tenant_prep', 'buyer_prep', 'property_legal'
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
    milestone_type VARCHAR(50), -- 'document', 'research', 'financial', 'legal', 'rental', 'purchase'
    target_date DATE,
    completed_date DATE,
    status VARCHAR(50) DEFAULT 'pending', -- pending, in_progress, completed, blocked
    priority VARCHAR(20) DEFAULT 'medium',
    description TEXT,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Spanish terms glossary
CREATE TABLE IF NOT EXISTS glossary (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    spanish_term VARCHAR(200) NOT NULL UNIQUE,
    english_translation VARCHAR(200) NOT NULL,
    category VARCHAR(100), -- 'rental', 'legal', 'property_features', 'financial', 'administrative'
    definition TEXT,
    example_usage TEXT
);

-- User preferences for scoring algorithm
CREATE TABLE IF NOT EXISTS scoring_preferences (
    id INTEGER PRIMARY KEY,
    weight_location INTEGER DEFAULT 25,
    weight_price INTEGER DEFAULT 20,
    weight_condition INTEGER DEFAULT 15,
    weight_features INTEGER DEFAULT 15,
    weight_building INTEGER DEFAULT 10,
    weight_costs INTEGER DEFAULT 15,

    ideal_neighborhoods TEXT,
    max_budget DECIMAL(10, 2),
    min_sqm DECIMAL(8, 2),
    min_bedrooms INTEGER,
    min_bathrooms DECIMAL(3, 1),

    requires_elevator BOOLEAN DEFAULT 0,
    requires_parking BOOLEAN DEFAULT 0,
    requires_ac BOOLEAN DEFAULT 0,
    requires_exterior BOOLEAN DEFAULT 1,

    max_building_age INTEGER,
    min_floor INTEGER,

    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Seed default scoring preferences
INSERT OR IGNORE INTO scoring_preferences (id) VALUES (1);

-- Seed comprehensive Spanish terms (Purchase & Rental)
INSERT OR IGNORE INTO glossary (spanish_term, english_translation, category, definition) VALUES
('Fianza', 'Legal Security Deposit', 'rental', 'Mandatory 1 month deposit for long-term rental (vivienda habitual) or 2 months for seasonal/commercial, deposited into the regional agency (EVha in Valencia)'),
('Garantía Adicional', 'Additional Guarantee', 'rental', 'Extra security deposit requested by landlord, legally capped at max 2 months for residential leases under LAU'),
('Contrato de Arrendamiento de Vivienda Habitual', 'Primary Residence Lease Agreement', 'rental', 'Long-term residential rental contract governed by LAU, giving the tenant right to annual renewals up to 5 years (7 if landlord is a company)'),
('Contrato de Temporada', 'Seasonal / Temporary Lease', 'rental', 'Short-to-medium term lease (1-11 months) requiring proof of temporary need (work, study, medical)'),
('Nóminas', 'Payslips / Salary Slips', 'rental', 'Monthly payslips required by landlords and rent default insurance (seguro de impago) to prove regular income, usually requesting the last 3'),
('Contrato Indefinido', 'Permanent Employment Contract', 'rental', 'Standard open-ended Spanish work contract, heavily favored by landlords for tenant solvency verification'),
('Seguro de Impago de Alquiler', 'Rental Default Insurance', 'rental', 'Insurance policy paid by landlord to guarantee rent in case of tenant default; insurer must approve tenant documents based on 30-35% salary ratio'),
('Empadronamiento (Padrón)', 'Municipal Resident Registration', 'administrative', 'Official registration at the Valencia City Council certifying residence at an address, needed for healthcare, public transport cards, and schools'),
('Avalista', 'Guarantor', 'rental', 'A third party who co-signs the lease guaranteeing payment if the tenant defaults'),
('Reserva / Señal', 'Holding / Reservation Deposit', 'rental', 'Small deposit paid to reserve an apartment and take it off the market while the lease is prepared and documents checked'),
('NIE', 'Foreign Identity Number', 'administrative', 'Número de Identificación de Extranjero - required for all legal transactions and rental leases in Spain'),
('ITP', 'Property Transfer Tax', 'financial', 'Impuesto de Transmisiones Patrimoniales - 10% in Valencia for second-hand properties'),
('IBI', 'Property Tax', 'financial', 'Impuesto sobre Bienes Inmuebles - annual property tax paid to municipality'),
('Nota Simple', 'Property Registry Extract', 'legal', 'Official document showing property ownership, charges, and legal status'),
('Certificado de Cargas', 'Certificate of Encumbrances', 'legal', 'Document showing any debts or charges on the property'),
('Gestoría', 'Administrative Agency', 'administrative', 'Company that handles bureaucratic procedures'),
('Trastero', 'Storage Room', 'property_features', 'Small storage space, usually in basement'),
('Comunidad', 'Community Fees', 'financial', 'Monthly fees for building maintenance and common areas'),
('Superficie Útil', 'Usable Area', 'property_features', 'Actual usable floor space (excluding walls)'),
('Cédula de Habitabilidad', 'Certificate of Habitability', 'legal', 'Document certifying the property is fit for residential use');

-- Seed default tenant preparation documents
INSERT OR IGNORE INTO documents (id, document_type, document_name, category, status, notes) VALUES
(1, 'NIE', 'NIE (Foreign Identity Number)', 'tenant_prep', 'needed', 'Required for signing lease and utility contracts in Spain'),
(2, 'bank_account', 'Spanish Bank Account (IBAN ES...)', 'tenant_prep', 'needed', 'For monthly direct debit (domiciliación bancaria) of rent & utilities'),
(3, 'nominas', 'Last 3 Payslips (3 Últimas Nóminas)', 'tenant_prep', 'needed', 'Key document for landlord solvency check and seguro de impago'),
(4, 'employment_contract', 'Permanent Work Contract (Contrato de Trabajo)', 'tenant_prep', 'needed', 'Shows proof of stable employment and passing probationary period'),
(5, 'tax_return', 'Latest Tax Return (Declaración de la Renta / IRPF)', 'tenant_prep', 'needed', 'Provides annual proof of earnings (or Vida Laboral document)'),
(6, 'empadronamiento', 'Certificado de Empadronamiento', 'tenant_prep', 'needed', 'Register at Ayuntamiento de Valencia once lease is signed');

-- Indexes
CREATE INDEX IF NOT EXISTS idx_properties_status ON properties(status);
CREATE INDEX IF NOT EXISTS idx_properties_type ON properties(listing_type);
CREATE INDEX IF NOT EXISTS idx_properties_neighborhood ON properties(neighborhood);
CREATE INDEX IF NOT EXISTS idx_properties_price ON properties(price);
CREATE INDEX IF NOT EXISTS idx_viewings_property ON viewings(property_id);
CREATE INDEX IF NOT EXISTS idx_financial_property ON financial_scenarios(property_id);
