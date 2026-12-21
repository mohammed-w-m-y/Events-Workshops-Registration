-- Project 8 schema alignment for the database already created in this project.
-- BACK UP your database first. Run once in MySQL Workbench with events_workshops selected.
USE events_workshops;

-- Add the fields expected by the provided frontend/API while preserving the existing fields.
ALTER TABLE events ADD COLUMN type VARCHAR(40) NULL;
ALTER TABLE events ADD COLUMN image_url VARCHAR(500) NULL;
UPDATE events SET type=COALESCE(type, 'workshop'), image_url=COALESCE(image_url, image);
ALTER TABLE events MODIFY type VARCHAR(40) NOT NULL DEFAULT 'workshop';

-- Registration records should point to the attendee form data, not the login users table.
ALTER TABLE registrations ADD COLUMN attendee_id INT NULL;
ALTER TABLE registrations MODIFY status ENUM('pending','confirmed','cancelled','registered','attended') DEFAULT 'registered';

-- Create contact inbox required by the assignment.
CREATE TABLE messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  email VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- After the migration, new registrations will populate attendee_id.
-- Existing rows remain untouched and can be backfilled manually if needed.
ALTER TABLE registrations MODIFY user_id INT NULL;
ALTER TABLE registrations ADD INDEX idx_registrations_attendee (attendee_id);
ALTER TABLE registrations ADD CONSTRAINT fk_registrations_attendee FOREIGN KEY (attendee_id) REFERENCES attendees(id) ON DELETE RESTRICT ON UPDATE CASCADE;
