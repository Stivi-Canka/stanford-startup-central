-- CHECK constraints run with the privileges of the role writing the row, so
-- student_profiles_skills_check (private.valid_short_tags) refused every
-- student profile save with 42501. The function is a pure, immutable
-- validator in the non-exposed private schema; authenticated may execute it.
grant execute on function private.valid_short_tags(text[], integer, integer) to authenticated;
