ALTER TABLE reviews 
ADD COLUMN captionCertification BOOLEAN DEFAULT NULL,
ADD COLUMN audienceSetting ENUM('made_for_kids', 'not_made_for_kids') DEFAULT NULL,
ADD COLUMN ageRestriction ENUM('none', 'age_18_plus') DEFAULT 'none';
