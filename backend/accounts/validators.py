from django.core.validators import RegexValidator

# Used by both the profile form and the checkout form.
phone_validator = RegexValidator(r'^03\d{9}$', 'Enter an 11-digit mobile number starting with 03.')
