-- Run after 00_schema.sql and 01_seed.sql to confirm install coverage.
SELECT table_name, row_count, CASE WHEN row_count >= 10 THEN 'OK' ELSE 'CHECK' END AS seed_status
FROM (
    SELECT 'planet' AS table_name, count(*)::int AS row_count FROM public.planet
    UNION ALL SELECT 'app_admin', count(*)::int FROM public.app_admin
    UNION ALL SELECT 'app_session', count(*)::int FROM public.app_session
    UNION ALL SELECT 'discovery', count(*)::int FROM public.discovery
    UNION ALL SELECT 'discovery_comment', count(*)::int FROM public.discovery_comment
    UNION ALL SELECT 'project', count(*)::int FROM public.project
    UNION ALL SELECT 'project_member', count(*)::int FROM public.project_member
    UNION ALL SELECT 'project_discovery', count(*)::int FROM public.project_discovery
    UNION ALL SELECT 'galaxy', count(*)::int FROM public.galaxy
    UNION ALL SELECT 'galaxy_member', count(*)::int FROM public.galaxy_member
    UNION ALL SELECT 'galaxy_system', count(*)::int FROM public.galaxy_system
    UNION ALL SELECT 'galaxy_system_member', count(*)::int FROM public.galaxy_system_member
    UNION ALL SELECT 'galaxy_project', count(*)::int FROM public.galaxy_project
    UNION ALL SELECT 'galaxy_discovery', count(*)::int FROM public.galaxy_discovery
    UNION ALL SELECT 'planet_follow', count(*)::int FROM public.planet_follow
    UNION ALL SELECT 'galaxy_follow', count(*)::int FROM public.galaxy_follow
    UNION ALL SELECT 'project_follow', count(*)::int FROM public.project_follow
    UNION ALL SELECT 'discovery_like', count(*)::int FROM public.discovery_like
    UNION ALL SELECT 'direct_conversation', count(*)::int FROM public.direct_conversation
    UNION ALL SELECT 'direct_conversation_member', count(*)::int FROM public.direct_conversation_member
    UNION ALL SELECT 'direct_message', count(*)::int FROM public.direct_message
    UNION ALL SELECT 'discovery_contribution', count(*)::int FROM public.discovery_contribution
    UNION ALL SELECT 'app_notification', count(*)::int FROM public.app_notification
    UNION ALL SELECT 'app_setting', count(*)::int FROM public.app_setting
) counts
ORDER BY table_name;

-- Relational checks required by the assignment.
SELECT 'planet -> app_admin (1:1)' AS relationship,
       count(*) FILTER (WHERE admin_id IS NOT NULL)::int AS linked_rows
FROM public.app_admin;
SELECT 'planet -> discovery (1:N)' AS relationship,
       count(DISTINCT planet_id)::int AS parent_rows, count(*)::int AS child_rows
FROM public.discovery;
SELECT 'discovery -> discovery_comment (1:N)' AS relationship,
       count(DISTINCT discovery_id)::int AS parent_rows, count(*)::int AS child_rows
FROM public.discovery_comment;
