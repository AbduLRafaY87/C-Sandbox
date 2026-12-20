#include <stdio.h>

void bonus(int x)
{
    x = x + 5;
    printf("%d\n", x);
}

void raise(int arr[], int length)
{
    for (int i = 0; i < length; i++)
    {
        arr[i] = arr[i] + 5;
    }
}

int main()
{
    int score = 50;
    int marks[3] = {60, 70, 80};

    bonus(score);
    printf("%d\n", score);

    raise(marks, 2);
    printf("%d %d %d\n", marks[0], marks[1], marks[2]);
    return 0;
}
