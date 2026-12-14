(() => {
 const hash=location.hash;
 const film=/^#(?:world|game|cast|intro|recall|archive)$/.test(hash);
 if(hash&&!film)location.replace('./story.html'+location.search+hash);
 else location.replace('../pv/'+location.search+hash);
})();
