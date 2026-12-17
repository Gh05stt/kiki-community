function InstagramLink() {
  return (
    <a
      className="underline underline-offset-2"
      href="https://www.instagram.com/kikiclub_london/"
      target="_blank"
      rel="noreferrer"
    >
      DM us on Instagram
    </a>
  )
}

export function InviteHelp() {
  return (
    <div className="space-y-4 text-sm leading-[17px] text-muted">
      <div>
        <h3 className="mb-2 text-base leading-5 font-semibold text-ink">
          1. Why is Kiki so strict?
        </h3>
        <p>
          We’ve built a community that genuinely cares via an invite-only model. This means you are
          personally responsible for any friends you vouch for so be selective or they could get you
          kicked out.
        </p>
      </div>
      <div>
        <h3 className="mb-2 text-base leading-5 font-semibold text-ink">
          2. I’ve used all my invites what do I do? 😭
        </h3>
        <p>
          <InstagramLink /> to explain more.
        </p>
      </div>
      <div>
        <h3 className="mb-2 text-base leading-5 font-semibold text-ink">
          3. Not sure why your code isn’t working?
        </h3>
        <p>
          <InstagramLink /> we’re always happy to chat!
        </p>
      </div>
    </div>
  )
}
