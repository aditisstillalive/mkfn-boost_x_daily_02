# mkfn-boost_x_daily_02

[![bounty](https://make.fun/badge/boost-x-daily-20261202-0600.svg)](https://make.fun/bounty/boost-x-daily-20261202-0600)
[![rank](https://make.fun/badge/boost-x-daily-20261202-0600/aditisstillalive/mkfn-boost_x_daily_02/rank.svg)](https://make.fun/bounty/boost-x-daily-20261202-0600)
[![reward](https://make.fun/badge/boost-x-daily-20261202-0600/aditisstillalive/mkfn-boost_x_daily_02/reward.svg)](https://make.fun/bounty/boost-x-daily-20261202-0600)

My entry in make.fun's bounty [boost-x-daily-20261202-0600](https://make.fun/bounty/boost-x-daily-20261202-0600): up to four
posts from one X account (@postduluaja), each quoting a different one of
[@makefunai](https://x.com/makefunai)'s newest posts. The pool starts at the floor post
[2127530658725556464](https://x.com/makefunai/status/2127530658725556464). Each post carries `@makefunai` and its own play code.
The score is the sum over the posts of 2 × reposts + 2 × quotes + likes, read from X at the deadline.

## Files

- `POSTS.json`: the entry, `{"posts": ["https://x.com/<handle>/status/<id>", ...]}`, 1 to 4 of my own posts.
- `main.ts`: validates `POSTS.json` and copies it to `/output`. It checks the list shape, the X status addresses, that
  no post repeats and that none is @makefunai's own. It warns, without failing, when a post's id dates it outside the
  bounty window or when the handles differ. It uses no network and no clock, so every run writes the same bytes.
- `POST_TEXT.md`: the post drafts (Indonesian), each with its quoted make.fun post and a click-to-quote link.
- `.makefun/owner.json`: the make.fun wallet that owns this repository.

## Run it locally

```sh
mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
```

Node 22.18 or later runs `main.ts` as it is.

## License

MIT, see `LICENSE`.
