#include <stdio.h>

int main()
{
    int count = 0;
    for (int i = 0; i < 4; i++)
    {
        for (int j = 0; j < 6; j++)
        {
            count++;
        }
    }
    printf("%d\n", count);

    count = 0;
    for (int i = 1; i <= 4; i++)
    {
        for (int j = 1; j <= i; j++)
        {
            count++;
        }
    }
    printf("%d\n", count);

    for (int i = 1; i <= 3; i++)
    {
        for (int j = 1; j <= 3; j++)
        {
            if (i == j)
            {
                printf("%d ", i * j);
            }
        }
    }
    printf("\n");
    return 0;
}
