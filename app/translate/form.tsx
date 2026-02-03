import Button from "view/components/Button";
import Input from "view/components/Input";

export function TranslateForm() {
  return (
    <form className="contents" method="POST" action="/translate">
      <fieldset className="flex flex-col items-start gap-6">
        <label className="flex flex-col gap-2 w-full">
          <span className="text-sm font-medium text-zinc-700">Engine</span>
          <select
            name="engine"
            defaultValue="yoda"
            className="p-3 border border-gray-400 rounded-md bg-white"
          >
            <option value="yoda">Yoda</option>
            <option value="pirate">Pirate</option>
          </select>
        </label>

        <label className="flex flex-col gap-2 w-full">
          <span className="text-sm font-medium text-zinc-700">Text</span>
          <Input
            name="text"
            required
            placeholder="Enter the text to translate here"
            className="w-full"
          />
        </label>
        <Button type="submit">Translate</Button>
      </fieldset>
    </form>
  );
}
