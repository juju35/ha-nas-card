# Arc Loader and Arc Control

Sends the versions of [Arc Loader](https://github.com/AuxXxilium/arc) and [Arc Control](https://github.com/AuxXxilium/arc-control) from DSM to a Home Assistant sensor, for the `arc` option of the cards. For Arc only, not for arx, a different loader.

## 1. The sensor

Merge [receiver.yaml](receiver.yaml) under the `template:` section of Home Assistant, and add a long random value to `secrets.yaml`:

```yaml
demo_arc_webhook: a-long-random-value
```

It takes only requests from the local network, and only version numbers. Keep the value private. Several machines: a webhook, a `unique_id` and a name for each.

## 2. The script

Copy [collect.sh](collect.sh) to the NAS and run it without an argument: it prints what it would send, and sends nothing.

```sh
sh collect.sh
```

It reads the version of the loader and of the package on the NAS, and asks GitHub for the address of the latest release of each. Nothing about your NAS is sent to GitHub. A version it cannot tell is left empty.

## 3. The schedule

Create a file that only the account of the task can read, with one line:

```text
url = "https://ha.example.org/api/webhook/a-long-random-value"
```

Then, in **Control Panel → Task Scheduler**, run this every hour and at boot, with an account that is not an administrator if it can read the versions:

```sh
sh /path/to/collect.sh /path/to/private.curl
```

The address must be HTTPS, with a certificate the NAS trusts.

## 4. The card

```yaml
type: custom:nas-card
arc:
  entity: sensor.demo_arc
```

To stop: remove the `arc` option, the task, its private file and the sensor.

`sh examples/arc/test-collector.sh` checks the script without DSM nor network.
