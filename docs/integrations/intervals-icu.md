# Watches through Intervals.icu

EZ writes the planned workouts to the athlete's own Intervals.icu calendar, and Intervals.icu passes the
next 7 days on to Garmin, Coros, Suunto, Wahoo, Amazfit, Huawei or Zwift.

- `api/watch.js`: connect, sync, disconnect, and the webhook that ticks done workouts off (`api/_lib/watchDone.js`). The token is in `watchConnections/{uid}`, closed to every client by the last rule of `firestore.rules`.
- `src/utils/intervalsWorkout.ts`: workout → Intervals.icu text. After a change run `npm run bundle:watch`.
- `src/services/watchService.ts`: the app side. `src/pages/athlete/Watch.tsx`: the athlete's page.
- `scripts/intervals/test-send.ts`: sends one test workout of each sport to your own account.

Without the three variables below the feature is off and nothing about watches shows in the app.\nThe webhook also needs `INTERVALS_WEBHOOK_SECRET` (the secret on the app's management page, with\n`https://www.edgarzanin.com/api/watch` as its address).

## Turning it on

1. Apply for an app at https://intervals.icu/oauth/apply and wait for approval.
2. Set the redirect URI to `https://www.edgarzanin.com/athlete/watch`.
3. In Vercel (Production) add `INTERVALS_CLIENT_ID`, `INTERVALS_CLIENT_SECRET` and
   `INTERVALS_REDIRECT_URI` (the address above), then redeploy. Never commit the secret.
4. Add Intervals.icu to the privacy policy before athletes connect.

## Text for the application (draft: check it and make it yours)

- **App name:** EZ Training Hub
- **Website:** https://www.edgarzanin.com
- **Privacy policy:** https://www.edgarzanin.com/privacy
- **Redirect URI:** https://www.edgarzanin.com/athlete/watch
- **Scopes:** `CALENDAR:WRITE`, `SETTINGS:READ`, `ACTIVITY:READ` (optional for the athlete)

> EZ Training Hub is the private coaching app of one endurance and strength coach, used by the athletes
> they train. The coach plans running, cycling, swimming and strength workouts in EZ. With the
> athlete's permission, EZ adds those planned workouts to the athlete's own Intervals.icu calendar, so
> they reach the athlete's watch, and updates or removes them when the plan changes.
>
> CALENDAR:WRITE is used only for the events EZ creates (each has our external_id). SETTINGS:READ is
> used to read the threshold heart rate, to express heart rate targets, and to check that
> "Upload planned workouts" is on so we can guide the athlete. Tokens are stored on our server only
> and deleted when the athlete disconnects.
>
> One question: we would also like to mark a workout as done in EZ when the athlete completes it. Are
> activities that come from Garmin available to OAuth apps through the API, may they be shown to the
> athlete's coach with the athlete's consent, and is there a webhook for them?
