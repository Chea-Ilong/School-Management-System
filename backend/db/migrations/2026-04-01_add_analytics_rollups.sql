-- 2026-04-01_add_analytics_rollups.sql

create or replace view analytics_monthly_revenue as
select
  to_char(date_trunc('month', payment_date), 'YYYY-MM') as month,
  sum(amount)::numeric(12,2) as total_amount
from payments
where status = 'completed'
group by 1;

create or replace view analytics_enrollment_monthly as
select
  class_id,
  to_char(date_trunc('month', enrolled_at), 'YYYY-MM') as month,
  count(*)::integer as total_enrollments
from enrollments
group by 1, 2;
