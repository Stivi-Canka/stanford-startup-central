-- Intro requests can't be withdrawn (deleted) by the requester: the daily rate
-- limit counts existing rows, so send → delete → resend would get around it and
-- notify the startup's team again each time. Account deletion still cascades.
drop policy "Requesters withdraw pending requests" on public.intro_requests;
revoke delete on public.intro_requests from authenticated;
