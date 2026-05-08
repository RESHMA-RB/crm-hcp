-- Sample HCP seed data
-- Run after creating tables: python -c "from db.database import Base, engine; from db import models; Base.metadata.create_all(bind=engine)"

INSERT INTO hcps (name, specialty, affiliation, email, phone, preferred_channel, engagement_score) VALUES
  ('Dr. Priya Mehta',    'Oncology',    'Apollo Hospital, Mumbai',           'pmehta@apollo.in',       '+91-9876543210', 'in-person', 7.5),
  ('Dr. Rajiv Sharma',   'Cardiology',  'Fortis Heart Institute, Delhi',     'rsharma@fortis.in',      '+91-9876500001', 'phone',     5.0),
  ('Dr. Ananya Rao',     'Neurology',   'NIMHANS, Bengaluru',                'arao@nimhans.ac.in',     '+91-8023456789', 'email',     3.5),
  ('Dr. Kiran Patel',    'Oncology',    'Tata Memorial Centre, Mumbai',      'kpatel@tmc.gov.in',      '+91-9988776655', 'virtual',   8.0),
  ('Dr. Suresh Iyer',    'Hematology',  'CMC Vellore',                       'siyer@cmcvellore.ac.in', '+91-4162281000', 'in-person', 6.0);
