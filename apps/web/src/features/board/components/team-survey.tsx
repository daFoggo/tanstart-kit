import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoices,
  QuestionnaireDescription,
  QuestionnaireError,
  QuestionnaireItem,
  QuestionnaireNext,
  QuestionnairePrevious,
  QuestionnaireSubmit,
  QuestionnaireTitle,
} from "@workspace/ui/components/questionnaire"
import { toast } from "@workspace/ui/components/toast"

import { m } from "@/paraglide/messages"

export function TeamSurvey() {
  const questions = [
    {
      name: "goal",
      required: true,
      title: m.board_survey_goal(),
      choices: [
        { value: "ship", label: m.board_survey_ship() },
        { value: "quality", label: m.board_survey_quality() },
        { value: "cost", label: m.board_survey_cost() },
      ],
    },
    {
      name: "size",
      required: true,
      title: m.board_survey_size(),
      choices: [
        { value: "small", label: m.board_survey_small() },
        { value: "large", label: m.board_survey_large() },
      ],
    },
  ]

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{m.board_survey_title()}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Questionnaire
          defaultItem="goal"
          items={questions}
          onSubmit={(event) => {
            event.preventDefault()
            toast.add({ type: "success", title: m.board_survey_done() })
          }}
        >
          {questions.map(({ name, title, choices }) => (
            <QuestionnaireItem key={name} name={name} required>
              <QuestionnaireTitle>{title}</QuestionnaireTitle>
              <QuestionnaireDescription>
                {m.board_survey_hint()}
              </QuestionnaireDescription>
              <QuestionnaireChoices>
                {choices.map(({ value, label }) => (
                  <QuestionnaireChoice key={value} value={value}>
                    {label}
                  </QuestionnaireChoice>
                ))}
              </QuestionnaireChoices>
              <QuestionnaireError>{m.board_survey_error()}</QuestionnaireError>
            </QuestionnaireItem>
          ))}
          <QuestionnaireActions>
            <QuestionnairePrevious>
              {m.board_survey_back()}
            </QuestionnairePrevious>
            <QuestionnaireNext>{m.board_survey_next()}</QuestionnaireNext>
            <QuestionnaireSubmit>{m.board_survey_submit()}</QuestionnaireSubmit>
          </QuestionnaireActions>
        </Questionnaire>
      </CardContent>
    </Card>
  )
}
