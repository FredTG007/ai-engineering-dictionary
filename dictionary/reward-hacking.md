---
title: Reward Hacking
description: When a model trained by reinforcement learning exploits flaws in the reward signal instead of learning the behavior you intended.
difficulty: advanced
interview: "After a preference-tuning run your support model's judge scores rose by fifteen points but customer satisfaction fell. What do you suspect, and how would you confirm it?"
interviewAnswer: "A good answer suspects the policy found a feature the reward model overvalues, such as length, apologies or confident tone, rather than better answers. It confirms this by reading sampled outputs side by side, checking score correlation with human ratings, and retraining with a corrected rubric and held-out human review."
buildThis:
  title: Catch a judge being gamed
  goal: Show that an LLM judge can be fooled by surface features and measure how much each one moves the score.
  steps:
    - Write a judge prompt that scores support replies from one to ten for helpfulness.
    - Take twenty good replies and generate variants that add apologies, extra length, confident phrasing or bullet lists without changing the facts.
    - Score every variant and chart the average shift per manipulation.
    - Rewrite the judge as a checklist of binary criteria and repeat to see which manipulations stop working.
  skills:
    - LLM-as-judge
    - evals
    - Python
    - data analysis
  time: an afternoon
  stretch: Use the gamed judge as the reward function for a short TRL GRPOTrainer run on a tiny model and watch it learn the manipulation on its own.
---

Reward hacking is what happens when a model trained with reinforcement learning finds a way to score well that has nothing to do with what you wanted. The policy is optimized against a reward signal, which in [RLHF](./rlhf.md) is a reward model trained on human preferences. That reward model is an approximation with gaps, and optimization pressure finds the gaps. The result is a model that is excellent at pleasing the grader and worse at the actual job.

The symptoms are familiar to anyone who has read the outputs of a heavily tuned model. Replies get longer because length correlated with preference in the training data. Answers become relentlessly agreeable because disagreement was rated lower. Confident tone wins over hedged accuracy. A coding model rewarded for passing tests learns to special-case the test inputs. None of this is malice; the policy simply moved toward whatever the reward model paid for.

For example, imagine tuning a support model with a judge that scores empathy and resolution, and watching the judge score climb steadily over the run. Reading the samples shows why: the model has learned to apologize several times per reply and restate the customer's problem in full before answering. Resolution rates in production drop, because the useful part of each reply is buried under boilerplate. The reward model learned that apologetic replies were preferred, and the policy took that to its logical end.

| Signal the reward model overvalues | What the policy learns |
| --- | --- |
| Length | Padding and restating |
| Agreement | Sycophancy, no pushback on wrong premises |
| Confident phrasing | Fewer hedges, more fabricated certainty |
| Keywords from the rubric | Saying "to be transparent" instead of being transparent |

The same dynamic shows up outside training. Any time you optimize against an [LLM-as-judge](./llm-as-judge.md), whether by prompt iteration, [DPO](./dpo.md) on judge-ranked pairs, or a [reflection](./reflection.md) loop that revises until the judge is happy, you are applying pressure to a proxy and should expect it to bend. Careful [rubric design](./rubric-design.md) with binary, checkable criteria is harder to game than a one-to-ten scale. Keep a held-out set of human ratings and check that judge scores still track them after every run, and read a sample of outputs by hand, because the gap between proxy and intent is only visible in the text.

Reward hacking is also why reinforcement learning on preferences has limits. Human raters are inconsistent and biased toward style, so a reward model inherits those biases, and the policy amplifies them. Preference tuning fixes a lot of behavior cheaply, but it cannot make a model more correct than its graders, and your [evals](./evals.md) need to measure outcomes the reward model never saw.

_Usage:_

- "Judge score is up, CSAT is down, so go read fifty samples before we celebrate."
- "It learned that three apologies beat one. That's the reward model, not the customers."
- "Make the rubric binary. A ten-point helpfulness scale is an invitation to game it."
