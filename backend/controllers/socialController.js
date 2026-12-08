const { query, pool } = require('../database');

const name = req => req.user.unique_planetname;
const validId = value => /^[a-z0-9_-]{1,64}$/i.test(String(value || ''));

exports.search = async (req, res) => {
    const term = String(req.query.q || '').trim().slice(0, 80);
    const kind=String(req.query.kind||'planet');
    const limit=Math.min(8,Math.max(1,Number(req.query.limit)||8));const offset=Math.max(0,Number(req.query.offset)||0);
    if (!term) return res.json({ planets: [], discoveries: [], projects: [], galaxies:[] });
    try {
        const pattern = `%${term.replace(/[\\%_]/g, '\\$&')}%`;
        const [planets, discoveries] = await Promise.all([
            query(`SELECT p.unique_planetname,p.planet_name,p.user_icon,
                    EXISTS(SELECT 1 FROM public.planet_follow f WHERE f.follower_id=$2 AND f.followed_id=p.unique_planetname) AS is_following
                   FROM public.planet p WHERE $3='planet' AND (p.unique_planetname ILIKE $1 OR p.planet_name ILIKE $1) AND p.unique_planetname<>$2
                   ORDER BY p.unique_planetname LIMIT $4 OFFSET $5`, [pattern, name(req),kind,limit,offset]),
            query(`SELECT d.discovery_id,d.caption,d.img_id,d.planet_id AS planetname,p.planet_name,p.user_icon,
                          (SELECT count(*)::int FROM public.discovery_like il WHERE il.discovery_id=d.discovery_id) AS incentive_count,
                          (SELECT count(*)::int FROM public.discovery_comment cm WHERE cm.discovery_id=d.discovery_id) AS comment_count
                   FROM public.discovery d JOIN public.planet p ON p.unique_planetname=d.planet_id
                   WHERE $2='discovery' AND d.caption ILIKE $1 ORDER BY d.discovery_id DESC LIMIT $3 OFFSET $4`, [pattern,kind,limit,offset])
        ]);
        const projects=kind==='project'?await query('SELECT project_id,title,description,icon_id FROM public.project WHERE title ILIKE $1 OR description ILIKE $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3',[pattern,limit,offset]):{rows:[]};
        const galaxies=kind==='galaxy'?await query('SELECT galaxy_id,name,description,icon_id FROM public.galaxy WHERE is_public=TRUE AND (name ILIKE $1 OR description ILIKE $1) ORDER BY created_at DESC LIMIT $2 OFFSET $3',[pattern,limit,offset]):{rows:[]};
        res.json({ planets: planets.rows, discoveries: discoveries.rows,projects:projects.rows,galaxies:galaxies.rows });
    } catch (error) { console.error('Social search failed:', error); res.status(500).json({message:'Could not search right now.'}); }
};

exports.follow = async (req, res) => {
    const target = String(req.params.planetname || '').trim();
    if (!validId(target) || target === name(req)) return res.status(400).json({message:'Choose another valid planet.'});
    try {
        const found = await query('SELECT 1 FROM public.planet WHERE unique_planetname=$1', [target]);
        if (!found.rows.length) return res.status(404).json({message:'Planet not found.'});
        const existing = await query('DELETE FROM public.planet_follow WHERE follower_id=$1 AND followed_id=$2 RETURNING follower_id', [name(req), target]);
        const following = !existing.rows.length;
        if (following) await query('INSERT INTO public.planet_follow(follower_id,followed_id) VALUES($1,$2) ON CONFLICT DO NOTHING', [name(req), target]);
        res.json({following});
    } catch (error) { console.error('Follow update failed:', error); res.status(500).json({message:'Could not update follow right now.'}); }
};

exports.likeDiscovery = async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({message:'Invalid discovery.'});
    try {
        const owner = await query('SELECT planet_id FROM public.discovery WHERE discovery_id=$1', [id]);
        if (!owner.rows.length) return res.status(404).json({message:'Discovery not found.'});
        if (owner.rows[0].planet_id === name(req)) return res.status(403).json({message:'You cannot incentivize your own discovery.'});
        const removed = await query('DELETE FROM public.discovery_like WHERE discovery_id=$1 AND planet_id=$2 RETURNING discovery_id', [id,name(req)]);
        const liked = !removed.rows.length;
        if (liked) {
            await query('INSERT INTO public.discovery_like(discovery_id,planet_id) VALUES($1,$2) ON CONFLICT DO NOTHING',[id,name(req)]);
        }
        const count = await query('SELECT count(*)::int AS count FROM public.discovery_like WHERE discovery_id=$1',[id]);
        res.json({liked,count:count.rows[0].count});
    } catch (error) { console.error('Discovery like failed:',error); res.status(500).json({message:'Could not update like right now.'}); }
};

exports.getNotifications = async (req,res) => {
    try {
        const result=await query(`SELECT n.notification_id,n.notification_type,n.discovery_id,n.created_at,n.read_at,n.recipient_id,n.system_sender,
            p.unique_planetname AS actor_id,p.planet_name,p.user_icon,n.project_id,
            dc.amount AS contribution_amount,dc.message_text AS contribution_message,d.caption AS discovery_caption,
            (
                EXISTS(SELECT 1 FROM public.planet_follow f WHERE f.follower_id=$1 AND f.followed_id=n.actor_id)
                OR EXISTS(
                    SELECT 1 FROM public.galaxy_follow gf
                    WHERE gf.follower_id=$1 AND (
                        (n.discovery_id IS NOT NULL AND (
                            EXISTS(SELECT 1 FROM public.galaxy_discovery gd WHERE gd.galaxy_id=gf.galaxy_id AND gd.discovery_id=n.discovery_id)
                            OR EXISTS(SELECT 1 FROM public.project_discovery pd JOIN public.galaxy_project gp ON gp.project_id=pd.project_id WHERE gp.galaxy_id=gf.galaxy_id AND pd.discovery_id=n.discovery_id)
                        ))
                        OR (n.project_id IS NOT NULL AND EXISTS(SELECT 1 FROM public.galaxy_project gp WHERE gp.galaxy_id=gf.galaxy_id AND gp.project_id=n.project_id))
                    )
                )
                OR EXISTS(
                    SELECT 1 FROM public.project_follow pf
                    WHERE pf.follower_id=$1 AND (
                        (n.project_id IS NOT NULL AND pf.project_id=n.project_id)
                        OR (n.discovery_id IS NOT NULL AND EXISTS(
                            SELECT 1 FROM public.project_discovery pd
                            WHERE pd.project_id=pf.project_id AND pd.discovery_id=n.discovery_id
                        ))
                    )
                )
            ) AS actor_is_followed
            FROM public.app_notification n JOIN public.planet p ON p.unique_planetname=n.actor_id
            LEFT JOIN public.discovery_contribution dc ON dc.contribution_id=n.contribution_id
            LEFT JOIN public.discovery d ON d.discovery_id=n.discovery_id
            WHERE n.recipient_id=$1 AND n.notification_type IN ('discovery_post','project_post','contribution')
            ORDER BY n.created_at DESC LIMIT 100`,[name(req)]);
        res.json({notifications:result.rows});
    }catch(error){console.error('Notification fetch failed:',error);res.status(500).json({message:'Could not load notifications.'});}
};
exports.getFollowers = async (req,res) => {
    const target=String(req.params.planetname||'').trim();
    if(!validId(target)) return res.status(400).json({message:'Choose a valid planet.'});
    try {
        const result=await query(`SELECT p.unique_planetname,p.planet_name,p.user_icon,
            EXISTS(SELECT 1 FROM public.planet_follow mine WHERE mine.follower_id=$2 AND mine.followed_id=p.unique_planetname) AS is_following
            FROM public.planet_follow f JOIN public.planet p ON p.unique_planetname=f.follower_id
            WHERE f.followed_id=$1 ORDER BY f.created_at DESC`,[target,name(req)]);
        res.json({followers:result.rows});
    } catch(error) { console.error('Follower list failed:',error);res.status(500).json({message:'Could not load followers.'}); }
};
exports.getDiscoveryIncentives = async (req,res) => {
    const id=Number(req.params.id);
    if(!Number.isSafeInteger(id)||id<1)return res.status(400).json({message:'Invalid discovery.'});
    try {
        const result=await query(`SELECT p.unique_planetname,p.planet_name,p.user_icon,
            EXISTS(SELECT 1 FROM public.planet_follow f WHERE f.follower_id=$2 AND f.followed_id=p.unique_planetname) AS is_following
            FROM public.discovery_like l JOIN public.planet p ON p.unique_planetname=l.planet_id
            WHERE l.discovery_id=$1 ORDER BY l.created_at DESC`,[id,name(req)]);
        res.json({incentives:result.rows});
    } catch(error) { console.error('Discovery incentives failed:',error);res.status(500).json({message:'Could not load incentives.'}); }
};
exports.readNotifications = async(req,res)=>{
    try{await query('UPDATE public.app_notification SET read_at=NOW() WHERE recipient_id=$1 AND read_at IS NULL',[name(req)]);res.json({ok:true});}
    catch(error){console.error('Notification update failed:',error);res.status(500).json({message:'Could not update notifications.'});}
};

exports.deleteNotification = async(req,res)=>{
    const id=Number(req.params.id);
    if(!Number.isSafeInteger(id)||id<1)return res.status(400).json({message:'Invalid notification.'});
    try{
        const removed=await query('DELETE FROM public.app_notification WHERE notification_id=$1 AND recipient_id=$2 RETURNING notification_id',[id,name(req)]);
        if(!removed.rows.length)return res.status(404).json({message:'Notification not found.'});
        res.json({ok:true});
    }catch(error){console.error('Notification deletion failed:',error);res.status(500).json({message:'Could not remove notification.'});}
};

exports.conversations = async(req,res)=>{
    try{
        const result=await query(`SELECT c.conversation_id,p.unique_planetname,p.planet_name,p.user_icon,
            (SELECT CASE WHEN m.deleted_at IS NOT NULL THEN 'Essa mensagem foi excluída' ELSE m.message_text END FROM public.direct_message m WHERE m.conversation_id=c.conversation_id ORDER BY m.created_at DESC LIMIT 1) AS last_message,
            (SELECT created_at FROM public.direct_message m WHERE m.conversation_id=c.conversation_id ORDER BY m.created_at DESC LIMIT 1) AS last_at
            FROM public.direct_conversation c JOIN public.direct_conversation_member mine ON mine.conversation_id=c.conversation_id AND mine.planet_id=$1
            JOIN public.direct_conversation_member other ON other.conversation_id=c.conversation_id AND other.planet_id<>$1
            JOIN public.planet p ON p.unique_planetname=other.planet_id
            ORDER BY last_at DESC NULLS LAST`,[name(req)]);
        res.json({conversations:result.rows});
    }catch(error){console.error('Conversation fetch failed:',error);res.status(500).json({message:'Could not load conversations.'});}
};
exports.openConversation=async(req,res)=>{
    const target=String(req.params.planetname||'').trim();
    if(!validId(target)||target===name(req))return res.status(400).json({message:'Choose another valid planet.'});
    const client=await require('../database').pool.connect();
    try{
        await client.query('BEGIN');
        const found=await client.query('SELECT 1 FROM public.planet WHERE unique_planetname=$1',[target]);
        if(!found.rows.length){await client.query('ROLLBACK');return res.status(404).json({message:'Planet not found.'});}
        let result=await client.query(`SELECT c.conversation_id FROM public.direct_conversation c
            JOIN public.direct_conversation_member a ON a.conversation_id=c.conversation_id AND a.planet_id=$1
            JOIN public.direct_conversation_member b ON b.conversation_id=c.conversation_id AND b.planet_id=$2
            WHERE (SELECT count(*) FROM public.direct_conversation_member m WHERE m.conversation_id=c.conversation_id)=2 LIMIT 1`,[name(req),target]);
        let id=result.rows[0]?.conversation_id;
        if(!id){result=await client.query('INSERT INTO public.direct_conversation DEFAULT VALUES RETURNING conversation_id');id=result.rows[0].conversation_id;await client.query('INSERT INTO public.direct_conversation_member(conversation_id,planet_id) VALUES($1,$2),($1,$3)',[id,name(req),target]);}
        await client.query('COMMIT');res.status(200).json({conversation_id:id});
    }catch(error){await client.query('ROLLBACK').catch(()=>{});console.error('Open conversation failed:',error);res.status(500).json({message:'Could not open conversation.'});}finally{client.release();}
};

exports.editMessage=async(req,res)=>{const id=Number(req.params.id),text=String(req.body.message_text||'').trim();if(!Number.isSafeInteger(id)||!text||text.length>2000)return res.status(400).json({message:'Enter a message of 1–2,000 characters.'});try{const r=await query('UPDATE public.direct_message SET message_text=$1,edited_at=NOW() WHERE message_id=$2 AND planet_id=$3 AND deleted_at IS NULL RETURNING message_id,message_text,created_at,edited_at',[text,id,name(req)]);if(!r.rows.length)return res.status(404).json({message:'Message not found.'});res.json({message:r.rows[0]});}catch(e){res.status(500).json({message:'Could not edit message.'});}};
exports.deleteMessage=async(req,res)=>{const id=Number(req.params.id);if(!Number.isSafeInteger(id)||id<1)return res.status(400).json({message:'Invalid message.'});try{const r=await query("UPDATE public.direct_message SET deleted_at=NOW() WHERE message_id=$1 AND planet_id=$2 AND deleted_at IS NULL RETURNING message_id",[id,name(req)]);if(!r.rows.length)return res.status(404).json({message:'Message not found.'});res.json({ok:true});}catch(e){res.status(500).json({message:'Could not remove message.'});}};
exports.contribute = async (req, res) => {
    const id = Number(req.params.id);
    const amount = Math.round(Number(req.body.amount) * 100) / 100;
    const message = String(req.body.message || '').trim().slice(0, 500);
    if (!Number.isSafeInteger(id) || id < 1 || !Number.isFinite(amount) || amount < 1 || amount > 1000000) {
        return res.status(400).json({ message: 'Enter a valid simulated contribution amount.' });
    }
    let client;
    try {
        client = await pool.connect();
        await client.query('BEGIN');
        const discovery = await client.query('SELECT planet_id FROM public.discovery WHERE discovery_id=$1 FOR SHARE', [id]);
        if (!discovery.rows.length) { await client.query('ROLLBACK'); return res.status(404).json({ message: 'Discovery not found.' }); }
        const donor = name(req), recipient = discovery.rows[0].planet_id;
        if (donor === recipient) { await client.query('ROLLBACK'); return res.status(403).json({ message: 'You cannot contribute to your own discovery.' }); }
        const contribution = await client.query(
            'INSERT INTO public.discovery_contribution(discovery_id,contributor_id,recipient_id,amount,message_text) VALUES($1,$2,$3,$4,$5) RETURNING contribution_id',
            [id, donor, recipient, amount, message]
        );
        const contributionId = contribution.rows[0].contribution_id;
        await client.query(`INSERT INTO public.app_notification(recipient_id,actor_id,notification_type,discovery_id,contribution_id,system_sender) VALUES($1,$2,'contribution',$3,$4,true)`, [recipient, donor, id, contributionId]);
        await client.query(`INSERT INTO public.app_notification(recipient_id,actor_id,notification_type,discovery_id,contribution_id,system_sender) VALUES($1,$1,'contribution',$2,$3,true)`, [donor, id, contributionId]);
        await client.query('COMMIT');
        res.status(201).json({ ok: true, contribution_id: contributionId, simulated: true });
    } catch (error) {
        if (client) await client.query('ROLLBACK').catch(() => {});
        console.error('Simulated contribution failed:', error);
        res.status(500).json({ message: 'Could not record contribution.' });
    } finally { client?.release(); }
};
exports.messages=async(req,res)=>{
    const id=Number(req.params.id);if(!Number.isSafeInteger(id)||id<1)return res.status(400).json({message:'Invalid conversation.'});
    try{const member=await query('SELECT 1 FROM public.direct_conversation_member WHERE conversation_id=$1 AND planet_id=$2',[id,name(req)]);if(!member.rows.length)return res.status(404).json({message:'Conversation not found.'});const result=await query(`SELECT m.message_id,CASE WHEN m.deleted_at IS NOT NULL THEN 'Essa mensagem foi excluída' ELSE m.message_text END AS message_text,(m.deleted_at IS NOT NULL) AS is_deleted,m.created_at,m.planet_id AS sender_id,p.planet_name FROM public.direct_message m JOIN public.planet p ON p.unique_planetname=m.planet_id WHERE m.conversation_id=$1 ORDER BY m.created_at ASC LIMIT 200`,[id]);res.json({messages:result.rows});}
    catch(error){console.error('Message fetch failed:',error);res.status(500).json({message:'Could not load messages.'});}
};
exports.sendMessage=async(req,res)=>{
    const id=Number(req.params.id),text=String(req.body.message_text||'').trim();if(!Number.isSafeInteger(id)||id<1)return res.status(400).json({message:'Invalid conversation.'});if(!text||text.length>2000)return res.status(400).json({message:'Messages must contain 1–2,000 characters.'});
    try{const members=await query('SELECT planet_id FROM public.direct_conversation_member WHERE conversation_id=$1',[id]);if(!members.rows.some(row=>row.planet_id===name(req)))return res.status(404).json({message:'Conversation not found.'});const saved=await query('INSERT INTO public.direct_message(conversation_id,planet_id,message_text) VALUES($1,$2,$3) RETURNING message_id,message_text,created_at,planet_id AS sender_id',[id,name(req),text]);const recipient=members.rows.find(row=>row.planet_id!==name(req));if(recipient)await query(`INSERT INTO public.app_notification(recipient_id,actor_id,notification_type) VALUES($1,$2,'message')`,[recipient.planet_id,name(req)]);res.status(201).json({message:saved.rows[0]});}
    catch(error){console.error('Message send failed:',error);res.status(500).json({message:'Could not send message.'});}
};
