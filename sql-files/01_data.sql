-- Saturnium SQL snapshot. Execute in order on a fresh PostgreSQL database.
-- Source: saturnium_app / PostgreSQL 18.6.
BEGIN;
-- Full row snapshot: 24 tables, 143 rows.
SET LOCAL TIME ZONE 'UTC';
SET LOCAL standard_conforming_strings = on;

-- public.app_admin: 2 rows.
INSERT INTO "public"."app_admin" ("admin_id", "admin_canmanageplanets", "admin_canmanagediscoveries", "admin_canmanageprojects", "admin_canmanagegalaxies") VALUES
('gleversonrafael', 'true', 'true', 'true', 'true'),
('Void_alph075', 'true', 'true', 'true', 'true');

-- public.app_notification: 11 rows.
INSERT INTO "public"."app_notification" ("notification_id", "recipient_id", "actor_id", "notification_type", "discovery_id", "project_id", "contribution_id", "system_sender", "created_at", "read_at") VALUES
('11', 'alberteinstein', 'gleversonrafael', 'message', NULL, NULL, NULL, 'false', '2026-12-08 00:00:37.570284+00', NULL),
('12', 'Void_alph075', 'gleversonrafael', 'message', NULL, NULL, NULL, 'false', '2026-12-08 01:01:38.556722+00', NULL),
('13', 'Void_alph075', 'gleversonrafael', 'message', NULL, NULL, NULL, 'false', '2026-12-08 01:01:51.396773+00', NULL),
('14', 'gleversonrafael', 'joaovitor', 'message', NULL, NULL, NULL, 'false', '2026-12-08 01:02:19.467353+00', '2026-12-08 01:34:51.559112+00'),
('15', 'joaovitor', 'gleversonrafael', 'message', NULL, NULL, NULL, 'false', '2026-12-08 01:02:27.107372+00', '2026-12-08 01:34:57.928949+00'),
('16', 'joaovitor', 'gleversonrafael', 'message', NULL, NULL, NULL, 'false', '2026-12-08 01:30:16.626082+00', '2026-12-08 01:34:57.928949+00'),
('17', 'joaovitor', 'gleversonrafael', 'message', NULL, NULL, NULL, 'false', '2026-12-08 01:30:28.50005+00', '2026-12-08 01:34:57.928949+00'),
('18', 'joaovitor', 'gleversonrafael', 'contribution', '3', NULL, '11', 'true', '2026-12-08 01:34:42.978053+00', '2026-12-08 01:34:57.928949+00'),
('19', 'gleversonrafael', 'gleversonrafael', 'contribution', '3', NULL, '11', 'true', '2026-12-08 01:34:42.978053+00', '2026-12-08 01:34:51.559112+00'),
('23', 'joaovitor', 'gleversonrafael', 'message', NULL, NULL, NULL, 'false', '2026-12-08 01:41:01.404969+00', NULL),
('24', 'joaovitor', 'gleversonrafael', 'message', NULL, NULL, NULL, 'false', '2026-12-08 01:41:02.867259+00', NULL);

-- public.app_session: 4 rows.
INSERT INTO "public"."app_session" ("token_hash", "planet_id", "expires_at") VALUES
('30d51be99266f178ab810edde69d7c33528a7437f9b5a0c667e50edea3e5114f', 'gleversonrafael', '2026-12-15 01:32:47.106346+00'),
('60eefcbdabc7fcf6c036c94ad36cc66b6a14534c144dbdd8e02b7f5e778d981a', 'gleversonrafael', '2026-12-14 22:54:27.922716+00'),
('93e6d0d98eb72299de53c29a99324567ef36894651d4f35e0b07a411a2bccd37', 'joaovitor', '2026-12-15 00:40:16.794205+00'),
('c8ec6d99a6517b46ae0d1e4789312fde94d5a6525729581813a8029ed9130f2a', 'gabrielalves', '2026-12-15 00:22:11.950737+00');

-- public.app_setting: 10 rows.
INSERT INTO "public"."app_setting" ("setting_key", "setting_value", "description", "updated_at") VALUES
('app_name', 'Saturnium', 'Displayed application name', '2026-12-07 22:14:02.269761+00'),
('default_locale', 'en', 'Default interface locale', '2026-12-07 22:14:02.269761+00'),
('default_theme', 'deep-space', 'Visual theme identifier', '2026-12-07 22:14:02.269761+00'),
('feed_page_size', '10', 'Discoveries requested in one feed page', '2026-12-07 22:14:02.269761+00'),
('max_comment_length', '2000', 'Maximum comment length', '2026-12-07 22:14:02.269761+00'),
('max_contribution', '1000000', 'Maximum simulated contribution in BRL', '2026-12-07 22:14:02.269761+00'),
('max_discovery_caption', '2200', 'Maximum discovery caption length', '2026-12-07 22:14:02.269761+00'),
('max_message_length', '2000', 'Maximum direct message length', '2026-12-07 22:14:02.269761+00'),
('payment_mode', 'simulated', 'No real payment processor is connected', '2026-12-07 22:14:02.269761+00'),
('session_cookie', 'saturnium_session', 'HTTP-only authentication cookie name', '2026-12-07 22:14:02.269761+00');

-- public.direct_conversation: 13 rows.
INSERT INTO "public"."direct_conversation" ("conversation_id", "created_at") VALUES
('1', '2026-12-07 22:14:02.269761+00'),
('2', '2026-12-07 22:14:02.269761+00'),
('3', '2026-12-07 22:14:02.269761+00'),
('4', '2026-12-07 22:14:02.269761+00'),
('5', '2026-12-07 22:14:02.269761+00'),
('6', '2026-12-07 22:14:02.269761+00'),
('7', '2026-12-07 22:14:02.269761+00'),
('8', '2026-12-07 22:14:02.269761+00'),
('9', '2026-12-07 22:14:02.269761+00'),
('10', '2026-12-07 22:14:02.269761+00'),
('11', '2026-12-08 00:00:17.927027+00'),
('12', '2026-12-08 01:01:35.330225+00'),
('13', '2026-12-08 01:02:12.984744+00');

-- public.direct_conversation_member: 6 rows.
INSERT INTO "public"."direct_conversation_member" ("conversation_id", "planet_id") VALUES
('11', 'alberteinstein'),
('11', 'gleversonrafael'),
('12', 'gleversonrafael'),
('12', 'Void_alph075'),
('13', 'gleversonrafael'),
('13', 'joaovitor');

-- public.direct_message: 7 rows.
INSERT INTO "public"."direct_message" ("message_id", "conversation_id", "planet_id", "message_text", "created_at", "edited_at", "deleted_at") VALUES
('11', '11', 'gleversonrafael', 'What led you to the relativity theory?', '2026-12-08 00:00:37.56828+00', NULL, NULL),
('12', '12', 'gleversonrafael', 'Void alpha sou seu fã', '2026-12-08 01:01:38.553815+00', NULL, NULL),
('13', '12', 'gleversonrafael', 'Pode me dizer como você farma tanta aura', '2026-12-08 01:01:51.393666+00', NULL, NULL),
('14', '13', 'joaovitor', 'ola gleverson', '2026-12-08 01:02:19.465842+00', NULL, NULL),
('17', '13', 'gleversonrafael', 'Olá João!!!', '2026-12-08 01:30:28.498977+00', NULL, NULL),
('18', '13', 'gleversonrafael', 'Oláaa', '2026-12-08 01:41:01.403103+00', NULL, NULL),
('19', '13', 'gleversonrafael', 'olá mundo', '2026-12-08 01:41:02.865808+00', NULL, NULL);

-- public.discovery: 11 rows.
INSERT INTO "public"."discovery" ("discovery_id", "planet_id", "img_id", "caption", "created_at") VALUES
('1', 'alberteinstein', '24', 'E = mc²', '2026-12-07 23:17:19.296313+00'),
('2', 'gleversonrafael', '25', 'Olha a base ai!', '2026-12-08 00:44:27.052039+00'),
('3', 'joaovitor', '26', 'Adicionei a eletronica', '2026-12-08 00:45:05.848571+00'),
('4', 'nerddequintal', '27', 'Se você quer uma curiosidade bem nerd: nos jogos de Pokémon, o Super Nerd (Science Man) é uma classe de treinador que estreou na 1ª Geração e costuma usar Pokémon dos tipos Veneno e Elétrico ligados a objetos inanimados — e em HeartGold e SoulSilver, ele aparece acompanhado de um Pikachu robótico controlado remotamente que segura uma Poké Bol', '2026-12-08 00:51:50.36229+00'),
('5', 'nerddequintal', '28', 'O criador de One Punch Man começou por hobby no celular: O autor conhecido como ONE nasceu em Saitama (que inspirou o nome do protagonista) e começou a escrever e fazer desenhos básicos no próprio celular durante o ensino médio, antes de ter um computador. Ele lançou One Punch Man em julho de 2009 por diversão e precisou dar uma pausa em 2010 por questões pessoais e financeiras.', '2026-12-08 00:52:43.436692+00'),
('6', 'timocreia', '29', 'Olha que foto linda tirada com meu celular', '2026-12-08 00:53:02.78235+00'),
('7', 'berola', '30', 'Construi uma bomba caseira em casa. Clique e saiba mais sobre como fazer a sua', '2026-12-08 00:53:42.269463+00'),
('8', 'nerddequintal', '31', 'Como os lápis funcionam?
Os lápis funcionam porque o grafite é formado por camadas planas de átomos de carbono que deslizam facilmente umas sobre as outras. Quando você passa a ponta no papel, o atrito solta lâminas microscópicas desse material, que ficam presas nas fibras da celulose e criam o traço', '2026-12-08 00:54:47.372046+00'),
('9', 'Void_alph075', '32', 'Apenas Void Alpha.', '2026-12-08 00:58:57.451802+00'),
('10', 'Void_alph075', '33', 'Apenas void alpha 2.', '2026-12-08 00:59:22.126109+00'),
('11', 'gleversonrafael', '34', 'tesesesaadseesae', '2026-12-08 01:39:28.037072+00');

-- public.discovery_comment: 3 rows.
INSERT INTO "public"."discovery_comment" ("comment_id", "discovery_id", "planet_id", "comment_text", "created_at") VALUES
('11', '10', 'gleversonrafael', 'Teste', '2026-12-08 01:34:11.562441+00'),
('12', '10', 'gleversonrafael', 'Void alpha????', '2026-12-08 01:34:14.759657+00'),
('13', '10', 'gleversonrafael', 'é o verdadeiro????', '2026-12-08 01:34:18.936515+00');

-- public.discovery_contribution: 1 rows.
INSERT INTO "public"."discovery_contribution" ("contribution_id", "discovery_id", "contributor_id", "recipient_id", "amount", "message_text", "created_at") VALUES
('11', '3', 'gleversonrafael', 'joaovitor', '20.00', 'toma aqui parça', '2026-12-08 01:34:42.978053+00');

-- public.discovery_like: 2 rows.
INSERT INTO "public"."discovery_like" ("discovery_id", "planet_id", "created_at") VALUES
('1', 'gleversonrafael', '2026-12-07 23:38:44.614413+00'),
('10', 'gleversonrafael', '2026-12-08 01:32:53.625846+00');

-- public.galaxy: 11 rows.
INSERT INTO "public"."galaxy" ("galaxy_id", "owner_id", "name", "description", "country", "region", "city", "is_public", "created_at", "updated_at", "icon_id", "cover_id") VALUES
('11', 'gleversonrafael', 'UTFPR', 'UTFPR', 'Brazil', 'Paraná', 'Campo Mourão', 'true', '2026-12-07 23:55:57.173512+00', '2026-12-08 00:25:15.808575+00', '11-icon.png', '11-cover.png'),
('12', 'alberteinstein', 'Sociedade de Física', 'Sociedade Internacional de Física', 'Vários', 'Várias', 'Várias', 'true', '2026-12-08 00:10:31.329888+00', '2026-12-08 00:10:40.736621+00', '12-icon.png', '12-cover.png'),
('13', 'joaovitor', 'Projeto Integrador', 'Projeto Integrador da UTFPR 2028', 'Brazil', 'Paraná', 'Campo Mourão', 'false', '2026-12-08 00:12:11.475525+00', '2026-12-08 00:41:57.117177+00', '13-icon.png', '13-cover.png'),
('15', 'gleversonrafael', 'asdasd', 'assdadasd', '21321321', '324234', '23423432', 'true', '2026-12-08 00:12:43.617221+00', '2026-12-08 00:12:43.617221+00', NULL, NULL),
('16', 'gleversonrafael', 'asdasd', 'asdasd', '43242', '32423', 'asdasdsa', 'true', '2026-12-08 00:12:47.996643+00', '2026-12-08 00:12:47.996643+00', NULL, NULL),
('17', 'gleversonrafael', 'sadasd', '21321321', 'asdasda', '21321312', 'asdsad', 'true', '2026-12-08 00:12:53.193459+00', '2026-12-08 00:12:53.193459+00', NULL, NULL),
('18', 'gleversonrafael', 'asdasd', 'asdasda', 'asdasdas', 'asdasdsa', 'dasas', 'true', '2026-12-08 00:12:57.825671+00', '2026-12-08 00:12:57.825671+00', NULL, NULL),
('19', 'gleversonrafael', 'asdasdas', 'asdasdas', 'eassdasdas', 'eas', 'asdas', 'true', '2026-12-08 00:13:02.098056+00', '2026-12-08 00:13:02.098056+00', NULL, NULL),
('20', 'gleversonrafael', 'asdasdaasd', 'asdasd', 'asdasda', 'asda', 'asdasdasa', 'true', '2026-12-08 00:13:09.146165+00', '2026-12-08 00:13:09.146165+00', NULL, NULL),
('21', 'gleversonrafael', 'Galáxia Privada', 'Shhh!!', 'Nowhere', 'Nowhere', 'Nowhere', 'false', '2026-12-08 00:13:51.477668+00', '2026-12-08 00:14:09.923508+00', '21-icon.png', '21-cover.png'),
('22', 'gleversonrafael', 'asdasdas', 'dassadas', 'sadasdas', 'dasdadas', 'dasdasdas', 'true', '2026-12-08 00:14:31.526875+00', '2026-12-08 00:14:31.526875+00', NULL, NULL);

-- public.galaxy_discovery: 2 rows.
INSERT INTO "public"."galaxy_discovery" ("galaxy_id", "discovery_id", "system_id", "linked_at") VALUES
('11', '2', '11', '2026-12-08 00:44:27.052039+00'),
('11', '3', NULL, '2026-12-08 00:45:05.848571+00');

-- public.galaxy_follow: 1 rows.
INSERT INTO "public"."galaxy_follow" ("follower_id", "galaxy_id", "created_at") VALUES
('joaovitor', '11', '2026-12-08 01:36:47.437115+00');

-- public.galaxy_member: 15 rows.
INSERT INTO "public"."galaxy_member" ("galaxy_id", "planet_id", "status", "created_at") VALUES
('11', 'gabrielalves', 'accepted', '2026-12-08 00:22:22.920896+00'),
('11', 'gabrielsoares', 'accepted', '2026-12-08 00:21:57.870253+00'),
('11', 'gleversonrafael', 'accepted', '2026-12-07 23:55:57.173512+00'),
('11', 'joaovitor', 'accepted', '2026-12-08 00:21:17.293926+00'),
('12', 'alberteinstein', 'accepted', '2026-12-08 00:10:31.329888+00'),
('13', 'gleversonrafael', 'accepted', '2026-12-08 00:41:28.525432+00'),
('13', 'joaovitor', 'accepted', '2026-12-08 00:12:11.475525+00'),
('15', 'gleversonrafael', 'accepted', '2026-12-08 00:12:43.617221+00'),
('16', 'gleversonrafael', 'accepted', '2026-12-08 00:12:47.996643+00'),
('17', 'gleversonrafael', 'accepted', '2026-12-08 00:12:53.193459+00'),
('18', 'gleversonrafael', 'accepted', '2026-12-08 00:12:57.825671+00'),
('19', 'gleversonrafael', 'accepted', '2026-12-08 00:13:02.098056+00'),
('20', 'gleversonrafael', 'accepted', '2026-12-08 00:13:09.146165+00'),
('21', 'gleversonrafael', 'accepted', '2026-12-08 00:13:51.477668+00'),
('22', 'gleversonrafael', 'accepted', '2026-12-08 00:14:31.526875+00');

-- public.galaxy_project: 1 rows.
INSERT INTO "public"."galaxy_project" ("galaxy_id", "project_id", "system_id", "linked_at") VALUES
('11', '11', '11', '2026-12-08 00:48:59.729007+00');

-- public.galaxy_system: 5 rows.
INSERT INTO "public"."galaxy_system" ("system_id", "galaxy_id", "name", "description", "color_index", "created_at") VALUES
('11', '11', 'Técnico', 'Técnico da UTFPR', '7', '2026-12-08 00:19:42.159398+00'),
('12', '11', 'Ciência da Computação', 'Bacharelado em Ciência da Computação da UTFPR', '2', '2026-12-08 00:20:11.794483+00'),
('13', '13', 'Design', '', '1', '2026-12-08 00:40:45.026995+00'),
('14', '13', 'Marketing', '', '5', '2026-12-08 00:40:59.544559+00'),
('15', '13', 'Código', '', '3', '2026-12-08 00:41:09.341362+00');

-- public.galaxy_system_member: 9 rows.
INSERT INTO "public"."galaxy_system_member" ("galaxy_id", "system_id", "planet_id", "created_at") VALUES
('11', '11', 'gabrielalves', '2026-12-08 00:25:03.12471+00'),
('11', '11', 'gabrielsoares', '2026-12-08 00:25:05.498522+00'),
('11', '11', 'gleversonrafael', '2026-12-08 00:25:12.018946+00'),
('11', '11', 'joaovitor', '2026-12-08 00:25:07.746756+00'),
('13', '13', 'gleversonrafael', '2026-12-08 00:41:56.011566+00'),
('13', '13', 'joaovitor', '2026-12-08 00:41:50.985754+00'),
('13', '14', 'joaovitor', '2026-12-08 00:41:50.985754+00'),
('13', '15', 'gleversonrafael', '2026-12-08 00:41:56.011566+00'),
('13', '15', 'joaovitor', '2026-12-08 00:41:50.985754+00');

-- public.planet: 13 rows.
INSERT INTO "public"."planet" ("unique_planetname", "planet_name", "planet_email", "password_hash", "user_icon") VALUES
('alberteinstein', 'Albert Einstein', 'einstein@gmail.com', '$2b$12$wDskD..xANGgie01fCVqpep4ONL0PK6PgVQzrCatxwpMkb1zZOkTK', 'alberteinstein'),
('berola', 'Berola Oficial', 'berola@gmail.com', '$2b$12$Ecr7hxN1gdAjbJItF8oA0uWctPc2vn7VhWJbxR4XFQY/BhSvayTcS', 'berola'),
('gabrielalves', 'Gabriel Alves', 'gabrielalves@gmail.com', '$2b$12$SWgf74U6C47Yr7nw.F919.iXQjZemTSzjdwDt2sQ23iZFgg01Ugz2', 'gabrielalves'),
('gabrielsoares', 'Gabriel Soares', 'gabrielsoares@gmail.com', '$2b$12$ZecpPCoQ1nlgt8crEmLDpuw3k29b0qinA3YjdOF14PyMpaT3EJ85e', 'gabrielsoares'),
('gleversonrafael', 'Gleverson Rafael', 'gleverson@gmail.com', '$2b$12$yN2jckrGKaspkMzFLy3jAOsESM1ci/1Pldv0ir2AJjunI2Y4OfDhm', 'gleversonrafael'),
('joaovitor', 'João Vitor', 'joao@gmail.com', '$2b$12$VgaqiXSm6xYSHt26jIoCd.unHjIpEiAqLaTSQqHfMchwdsoJW07ey', 'joaovitor'),
('mariecurie', 'Marie Curie', 'curie@gmail.com', '$2b$12$3lDlxgUlT0BwFg6uuW988usmdluKJrQ2zj.lIu.7eLf3Ie8Wx/0/u', 'mariecurie'),
('maxplanck', 'Max Planck', 'planck@gmail.com', '$2b$12$MO4IjZ7O.cEXtqLv1yLdfuyXxIERIEP8owDvsHx2ozSOPEpqtFG36', 'maxplanck'),
('nerddequintal', 'Nerd de quintal', 'nerd@gmail.com', '$2b$12$rcYC41oBGV7HEOvmS4CN1e13DWNvYbAflo411gfr0fiGBE8d7/0vG', 'nerddequintal'),
('nielsbohr', 'Niels Bohr', 'bohr@gmail.com', '$2b$12$EbA/oFQw5PRfiqGXajwWL.0OyucY09R97EQUACkxBsGxxskH/Ir86', 'nielsbohr'),
('testecriacao', 'nome', 'teste@teste.com', '$2b$12$/hjqVViGhPRpm55MNYFHxOCqfR0C9jd34KUKE6/jScwUhqRnQ5twi', NULL),
('timocreia', 'Timocreia', 'timocreia@gmail.com', '$2b$12$JvDOyHCGK8q3blhJgKuv9Odd/yrPzipbZEfmYq92/8V.qjBEddvge', 'timocreia'),
('Void_alph075', 'Void Alpha75', 'void@gmail.com', '$2b$12$dpxby2tKsIWwoTiRr6OhVOJ4G8U7lTWnesBPqvuVSWUid3Vniw8T.', 'Void_alph075');

-- public.planet_follow: 1 rows.
INSERT INTO "public"."planet_follow" ("follower_id", "followed_id", "created_at") VALUES
('joaovitor', 'gleversonrafael', '2026-12-08 01:38:02.231148+00');

-- public.project: 10 rows.
INSERT INTO "public"."project" ("project_id", "owner_id", "title", "description", "icon_id", "cover_id", "created_at", "updated_at") VALUES
('11', 'gleversonrafael', 'OBAFOG 2026', 'Projeto de construção de um foguete com paraquedas e eletronica embarcada para 2026.', '11-icon.png', '11-cover.png', '2026-12-07 23:46:15.356335+00', '2026-12-08 00:48:59.729007+00'),
('13', 'gleversonrafael', 'Testes', 'asdasdas', NULL, NULL, '2026-12-08 00:47:05.446202+00', '2026-12-08 00:47:05.446202+00'),
('14', 'gleversonrafael', 'asdas', 'asdasdas', NULL, NULL, '2026-12-08 00:47:08.236283+00', '2026-12-08 00:47:08.236283+00'),
('15', 'gleversonrafael', 'dsadsa', 'ewqeqwdsa', NULL, NULL, '2026-12-08 00:47:10.539471+00', '2026-12-08 00:47:10.539471+00'),
('16', 'gleversonrafael', 'asdsad', 'asdeqweqw', NULL, NULL, '2026-12-08 00:47:12.71761+00', '2026-12-08 00:47:12.71761+00'),
('17', 'gleversonrafael', 'aseqwsdaasd', 'asdasdas', NULL, NULL, '2026-12-08 00:47:14.73193+00', '2026-12-08 00:47:14.73193+00'),
('18', 'gleversonrafael', 'asdsada', 'sasdaasdsa', NULL, NULL, '2026-12-08 00:47:16.733418+00', '2026-12-08 00:47:16.733418+00'),
('19', 'gleversonrafael', 'asdsadas', 'asdasdsaasdd', NULL, NULL, '2026-12-08 00:47:18.908566+00', '2026-12-08 00:47:18.908566+00'),
('20', 'gleversonrafael', 'asdasdasd', 'asdasdasasd', NULL, NULL, '2026-12-08 00:47:22.116404+00', '2026-12-08 00:47:22.116404+00'),
('21', 'gleversonrafael', 'sadsadsad', 'asdasdasasdas', NULL, NULL, '2026-12-08 00:47:24.806956+00', '2026-12-08 00:47:24.806956+00');

-- public.project_discovery: 3 rows.
INSERT INTO "public"."project_discovery" ("project_id", "discovery_id", "linked_at") VALUES
('11', '2', '2026-12-08 00:44:27.052039+00'),
('11', '3', '2026-12-08 00:45:05.848571+00'),
('11', '11', '2026-12-08 01:39:28.037072+00');

-- public.project_follow: 1 rows.
INSERT INTO "public"."project_follow" ("project_id", "follower_id", "created_at") VALUES
('11', 'joaovitor', '2026-12-08 00:45:20.256278+00');

-- public.project_member: 1 rows.
INSERT INTO "public"."project_member" ("project_id", "planet_id", "status", "created_at") VALUES
('11', 'joaovitor', 'accepted', '2026-12-08 00:43:15.521582+00');

SELECT pg_catalog.setval('"public"."app_notification_notification_id_seq"'::regclass, 25, true);
SELECT pg_catalog.setval('"public"."direct_conversation_conversation_id_seq"'::regclass, 13, true);
SELECT pg_catalog.setval('"public"."direct_message_message_id_seq"'::regclass, 19, true);
SELECT pg_catalog.setval('"public"."discovery_comment_comment_id_seq"'::regclass, 13, true);
SELECT pg_catalog.setval('"public"."discovery_contribution_contribution_id_seq"'::regclass, 11, true);
SELECT pg_catalog.setval('"public"."discovery_discovery_id_seq"'::regclass, 20, true);
SELECT pg_catalog.setval('"public"."discovery_img_id_seq"'::regclass, 35, true);
SELECT pg_catalog.setval('"public"."galaxy_galaxy_id_seq"'::regclass, 22, true);
SELECT pg_catalog.setval('"public"."galaxy_system_system_id_seq"'::regclass, 15, true);
SELECT pg_catalog.setval('"public"."project_project_id_seq"'::regclass, 21, true);

COMMIT;
