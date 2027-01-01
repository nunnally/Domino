update public.players
set photo_url = 'assets/vinicius-tigrinho.webp'
where id = '00000000-0000-4000-8000-000000000002'
  and photo_url in (
    '',
    'https://api.dicebear.com/9.x/thumbs/svg?seed=Vinicius',
    'https://api.dicebear.com/10.x/thumbs/svg?seed=Vinicius',
    'https://ichef.bbci.co.uk/ace/ws/640/cpsprodpb/FE3D/production/_125458056_nas.jpg.webp'
  );
